# Rsize — Arka Plan Silme Özelliği Tasarımı

**Tarih:** 2026-07-16
**Durum:** Onaylandı (kullanıcı onayı alındı)
**Temel:** `2026-07-16-rsize-design.md` üzerine eklenti — oradaki kararlar geçerliliğini korur.

## Amaç

Fotoğrafların arka planını yüksek kalitede (Canva düzeyi hedef) silen, isteğe bağlı bir ön işleme adımı. Silme açıkken fotoğraf önce arka planından arındırılır, sonra seçilen arka plan üzerinde 1:1 kareye çevrilir.

## Onaylanan kararlar

| Karar | Seçim |
|---|---|
| Kütüphane/model | **rembg**, onnxruntime CPU. İki mod (2026-07-16 revizyonu — 8 GB M1'de BiRefNet takas fırtınası tespiti üzerine kullanıcı onayıyla eklendi): **fast** = `isnet-general-use` (varsayılan, ~170 MB), **quality** = `birefnet-general` (~1 GB, sunucu için). Session'lar model adına göre önbelleklenir, ikisi de lazy. |
| Devreye girme | Arayüzde **"Arka planı sil"** aç/kapa anahtarı; varsayılan kapalı. Kapalıyken mevcut davranış bit düzeyinde değişmez. |
| Yeni arka plan | Seçilebilir: **Beyaz (varsayılan)** / özel renk (#RRGGBB) / **şeffaf** (yalnız PNG-WebP; JPEG seçiliyse otomatik beyaza düşer, arayüzde bilgi notu) |
| Dolgu etkileşimi | remove_bg açıkken kenar-medyan-rengi dolgusu devre dışı — dolgu `bg` seçiminden gelir |
| Eşzamanlılık | rembg çağrıları async katmanda `asyncio.Semaphore(2)` ile sınırlanır (final review bulgusu: threadpool-içi threading.Semaphore pool'u aç bırakıyordu; iç threading.Semaphore güvenlik katmanı olarak durur); upload kuyruğu değişmez |
| Model dağıtımı | Her iki model (isnet ~170 MB + BiRefNet ~1 GB) Docker build sırasında imaja gömülür — ilk istekte indirme yok. İmaj ~1,2 GB olur (kabul edildi) |
| Mimari | Yaklaşım A: süreç içi, tek container korunur (mikroservis ve harici API reddedildi) |

## Backend

### Yeni modül: `backend/app/bg_removal.py`

- `remove_background(img: Image.Image) -> Image.Image` — RGBA döner.
- rembg session'ı **lazy** yüklenir: ilk çağrıda `threading.Lock` altında bir kez `new_session("birefnet-general")`; sonraki çağrılar aynı session'ı kullanır.
- Modül düzeyi `_SEMAPHORE = threading.Semaphore(2)`; `remove_background` gövdesi semaphore içinde çalışır.
- Bu modül dışında hiçbir dosya rembg import etmez.

### `processing.py` değişikliği

`process_image(data, size, fmt, quality=90, remove_bg=False, bg="white")`:

1. Aç + EXIF düzelt + mod normalizasyonu (mevcut)
2. `remove_bg` ise: `bg_removal.remove_background(img)` → RGBA
3. Dolgu belirleme:
   - `remove_bg` kapalı → mevcut `edge_color(img)` (değişiklik yok)
   - `remove_bg` açık → `bg` çözümlemesi: `white` → (255,255,255); `#RRGGBB` → o renk; `transparent` → şeffaf tuval (yalnız fmt ∈ {png, webp}; fmt=jpeg ise beyaza düş)
4. `make_square` şeffaf tuvali desteklemeli: `fill=None` geçilirse tuval `RGBA (0,0,0,0)` olur ve alpha korunarak kaydedilir; aksi durumda mevcut RGB davranışı

### API: `POST /api/process` yeni parametreler

- `remove_bg: bool = False`
- `bg: str = "white"` — doğrulama regex'i: `^(white|transparent|#[0-9a-fA-F]{6})$`; geçersizse `422` Türkçe mesaj ("Geçersiz arka plan: white, transparent veya #RRGGBB olmalı")
- `bg_model: str = "fast"` — `fast|quality`; geçersizse `422` Türkçe mesaj ("Geçersiz model: fast veya quality olmalı")
- Yanıt gövdesi değişmez.

### Kalite modu (revizyon)

- `bg_removal.MODELLER = {"fast": "isnet-general-use", "quality": "birefnet-general"}`; `remove_background(img, mode="fast")`.
- Frontend: silme açıkken zemin seçicinin yanında "Kalite modu" radyo grubu: **Hızlı (önerilen)** / **Yüksek kalite (yavaş)**; varsayılan Hızlı. `bg_model` yalnız silme açıkken gönderilir.
- Docker: isnet modeli de imaja gömülür (~1,2 GB imaj).

## Docker

Dockerfile'a model ön-indirme katmanı: bağımlılık kurulumundan sonra `RUN python -c "from rembg import new_session; new_session('isnet-general-use'); new_session('birefnet-general')"` (model cache dizini imaj içinde kalır). Build süresi ve imaj boyutu artışı kabul edilmiştir.

## Frontend

- **SettingsPanel:** Flowbite toggle "Arka planı sil". Açıkken altında "Yeni arka plan" seçici: Beyaz / Renk (renk girişi, varsayılan #F5F5F5) / Şeffaf. Format=JPEG iken Şeffaf seçiliyse seçici yanında bilgi notu: "JPEG şeffaflık desteklemez — beyaz kullanılacak" (istek yine gönderilir, backend beyaza düşürür).
- **Upload isteği:** `api.js` `uploadFile` query'sine `remove_bg` ve `bg` eklenir.
- **FileCard:** silme açıkken "işleniyor" durumunda ibare "arka plan siliniyor…" olur; şeffaf sonuç önizlemesi satranç deseni (CSS `background-image` iki `linear-gradient`) üzerinde gösterilir.
- Türkçe metin, tam imlâ; geçişler ease-out (mevcut kurallar).

## Test stratejisi

- **Birim (hızlı, her zaman koşar):** `bg_removal.remove_background` monkeypatch'lenir (deterministik sahte RGBA döner). Testler: bg=white dolgu, bg=#RRGGBB dolgu, bg=transparent + png (alpha korunur), bg=transparent + jpeg (beyaza düşer), remove_bg=False iken mevcut kenar-rengi davranışının değişmediği (regresyon), geçersiz bg → 422.
- **Gerçek model (`@pytest.mark.slow`):** beyaz fonda kırmızı daire sentetik görsel → gerçek BiRefNet → merkez piksel opak, köşe şeffaf. Model diskte yoksa `pytest.skip`. Varsayılan koşuda dışlanır (`-m "not slow"` yapılandırması).
- Frontend: build + mevcut vitest yeşil kalır.

## Kapsam dışı (YAGNI)

- GPU desteği / CUDA
- Model seçici (u2net vs BiRefNet), portrait/matting varyantları
- Kare çevirmeden "sadece arka plan sil" modu
- Video, toplu API dışı işleme
