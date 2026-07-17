# Rsize — Proje Kuralları

Dikdörtgen fotoğrafları 1:1 kareye çeviren mini web uygulaması.
Tasarım dokümanı: `docs/superpowers/specs/2026-07-16-rsize-design.md` — mimari kararlar oradadır, çelişme.

## Mimari

- `backend/` — Python 3.12 + FastAPI + Pillow (+pillow-heif, +rembg/BiRefNet arka plan silme)
- Arka plan silme (BiRefNet) bellek ister: üretim sunucusunda ~6 GB RAM önerilir
- `frontend/` — Vite + React 18 + Tailwind CSS v4 + Flowbite
- Tek Docker container: FastAPI hem API'yi hem derlenmiş frontend'i sunar

## Frontend kuralları

1. **Bileşen kaynağı:** UI bileşenleri her zaman Flowbite'tan alınır. Kaynak öncelik sırası:
   - Flowbite MCP server kaynakları (`flowbite://components/...`, `flowbite://blocks/...`)
   - Yerel Pro dosyaları: `flowbite-mcp-pro-1.0.0/data/components/` ve `data/blocks/`
   - Sıfırdan bileşen yazmadan önce mutlaka Flowbite'ta karşılığı var mı kontrol et.
2. **Animasyonlar:** Her animasyon/mikro etkileşim işinde `emil-design-eng` skill'i KULLANILMALIDIR (Skill aracıyla yükle). Rastgele CSS animasyonu yazma; skill'in prensiplerine (doğal easing, amaçlı hareket, abartısız süreler) uy.
3. **Tailwind v4** konvansiyonları: `@theme` ile tema değişkenleri, utility-first; keyfi inline style yok.
4. **UI dili Türkçe** — tüm metin, hata mesajı ve etiketler Türkçe, tam imlâ ile.
5. Upload kuyruğu: aynı anda en fazla 6 paralel istek; dosya başına bağımsız durum (kuyrukta/yükleniyor/işleniyor/hazır/hata).
6. Dosya limitleri client-side de doğrulanır: 50 MB/dosya, 100 dosya/parti.

## Backend kuralları

1. FastAPI async uçlar; CPU-bound Pillow işleri `run_in_threadpool` ile çalıştırılır — event loop asla bloklanmaz.
2. Görsel işleme mantığı yalnızca `app/processing.py` içinde; API katmanı ince kalır.
3. `pillow-heif` her zaman register edilir (HEIC/HEIF/AVIF desteği).
4. Her görselde `ImageOps.exif_transpose` uygulanır (yön düzeltmesi).
5. Dolgu: kenar piksel şeritlerinden kanal bazında medyan renk; JPEG çıktıda RGBA bu renk üstüne flatten edilir.
6. Hata mesajları Türkçe ve açıklayıcı; bozuk dosya diğer dosyaların işlenmesini engellemez.
7. Geçici dosyalar 1 saat TTL ile silinir; kalıcı depolama/veritabanı YOK (YAGNI).

## Test kuralları

- Backend değişikliklerinde `pytest` çalıştırılır; işleme hattı testleri (pad geometrisi, kenar rengi, format dönüşümü, EXIF) yeşil olmadan iş bitmiş sayılmaz.
- TDD: önce test, sonra implementasyon (superpowers:test-driven-development).

## Komutlar

```bash
# Backend
cd backend && uvicorn app.main:app --reload      # geliştirme
cd backend && pytest                              # testler

# Frontend
cd frontend && npm run dev                        # geliştirme
cd frontend && npm run build                      # üretim derlemesi

# Tümü (üretim)
docker compose up -d
```

## Kapsam dışı (ekleme!)

Kullanıcı hesabı, veritabanı, kalıcı arşiv, crop modu — tasarım gereği kapsam dışıdır; kullanıcı istemeden ekleme.
