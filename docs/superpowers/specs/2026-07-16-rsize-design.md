# Rsize — Tasarım Dokümanı

**Tarih:** 2026-07-16
**Durum:** Onaylandı (kullanıcı onayı alındı)

## Amaç

Dikdörtgen fotoğrafları 1:1 kareye çeviren, toplu yükleme/indirme destekleyen mini web uygulaması. Kullanım modeli: hesapsız **yükle → işle → indir**. Hedef: 50 fotoğraf aynı anda (paralel) yüklenip saniyeler içinde işlenmeli.

## Onaylanan gereksinim kararları

| Karar | Seçim |
|---|---|
| 1:1 dönüşüm yöntemi | **Pad (dolgu)** — fotoğraf kırpılmaz, kısa kenara dolgu eklenir |
| Dolgu stili | **Kenar rengi uzatma** — fotoğrafın kenar piksellerinden baskın renk (medyan) hesaplanır, dolgu bu renkle yapılır. Tek renkli fonlu (stüdyo/ürün) fotoğraflar için idealdir |
| Çıktı boyutu | **Sabit, seçilebilir** — arayüzden hedef boyut seçilir (512 / 1080 / 2048 / özel), tüm çıktılar aynı boyutta |
| Çıktı formatı | **Kullanıcı seçer:** JPEG (varsayılan) / PNG / WebP, kalite 90 |
| Girdi formatları | JPEG, PNG, WebP, HEIC/HEIF, AVIF, TIFF, BMP, GIF (animasyonlu GIF ilk kareden statik işlenir) |
| Kullanım modeli | Hesapsız basit araç; dosyalar sunucuda 1 saat sonra otomatik silinir |
| Yığın davranışı | Frontend dosyaları ~6'lı paralel havuzla gönderir; dosya başına bağımsız işleme — biri bozuksa diğerleri etkilenmez |

## Mimari

```
Rsize/
├── backend/                  # FastAPI (Python 3.12)
│   ├── app/
│   │   ├── main.py           # API uçları + statik frontend servis
│   │   ├── processing.py     # Görsel işleme hattı (Pillow)
│   │   └── cleanup.py        # TTL temizlik görevi (1 saat)
│   ├── tests/
│   └── requirements.txt
├── frontend/                 # Vite + React + Tailwind v4 + Flowbite
│   └── src/
├── .claude/                  # CLAUDE.md kuralları + agents/
├── docs/superpowers/specs/   # tasarım dokümanları
├── Dockerfile                # multi-stage: frontend build → backend imajına kopyalanır
└── docker-compose.yml
```

Tek container deploy: FastAPI hem `/api/*` uçlarını hem derlenmiş React statik dosyalarını sunar. Sunucu kurulumu: `docker compose up -d`.

## Backend

**Kütüphaneler:** `fastapi`, `uvicorn[standard]`, `Pillow`, `pillow-heif` (HEIC/HEIF/AVIF), `python-multipart`

### API uçları

| Uç | Görev |
|---|---|
| `POST /api/process` | Tek dosya (multipart) + ayarlar (`size`, `format`, `quality`) → işler, `{id, width, height, url}` döner |
| `GET /api/result/{id}` | İşlenmiş dosyayı döndürür (önizleme + tekli indirme) |
| `POST /api/zip` | `{ids: [...]}` → seçili sonuçları ZIP olarak stream eder (toplu indirme) |
| `GET /health` | Sağlık kontrolü (Docker healthcheck) |

### İşleme hattı (`processing.py`)

1. Dosyayı Pillow ile aç (`pillow-heif` register edilir); açılamıyorsa `415` + açıklayıcı hata
2. EXIF orientation düzeltmesi (`ImageOps.exif_transpose`)
3. Kenar baskın rengi: dört kenardan piksel şeridi örneklenir, kanal bazında **medyan** alınır
4. Hedef boyutta kare tuval oluştur, kenar rengiyle doldur
5. Fotoğrafı orantıyı koruyarak sığdır (contain, LANCZOS), ortala ve yapıştır
6. Seçilen formatta kaydet (JPEG'e giderken RGBA → kenar rengi üstüne flatten)

### Sınırlar, temizlik, hata yönetimi

- Dosya başına **50 MB**, parti başına **100 dosya** (frontend de doğrular)
- Sonuçlar `tmp` dizininde `{uuid}` adıyla; arka plan görevi **1 saatten** eski dosyaları siler
- Bozuk/desteklenmeyen dosya → sadece o dosya hatalı işaretlenir; API açıklayıcı Türkçe mesaj döner
- İşleme CPU-bound olduğundan thread pool'da çalışır (`run_in_threadpool`) — event loop bloklanmaz

## Frontend

**Stack:** Vite + React 18 + Tailwind CSS v4 + Flowbite (bileşenler Flowbite MCP / `flowbite-mcp-pro` kaynağından alınır)

### Akış

1. Sürükle-bırak dropzone'a fotoğraflar bırakılır (veya dosya seçici)
2. Ayar paneli: boyut (512 / 1080 / 2048 / özel), format (JPEG/PNG/WebP), kalite
3. Her dosya bir kartta: küçük önizleme + durum (kuyrukta → yükleniyor → işleniyor → hazır ✓ / hata ✗) + ilerleme çubuğu
4. Upload kuyruğu: aynı anda **6 paralel** istek; 50 dosya sırayla değil akarak işlenir
5. Bitince: önce/sonra önizleme, tekli indirme, **"Tümünü indir (ZIP)"**

### Kurallar

- UI dili **Türkçe**
- Bileşenler Flowbite'tan (dropzone, progress, card, select, toast, navbar)
- Animasyonlar **emil-design** skill kurallarıyla (kart giriş animasyonları, progress geçişleri, mikro etkileşimler)
- Hata durumları toast + kart rozetiyle gösterilir

## .claude/ yapısı (rules & agents)

- `CLAUDE.md` — proje kuralları: Flowbite bileşen kaynağı, emil-design zorunluluğu, Tailwind v4 konvansiyonları, backend standartları, Türkçe UI
- `.claude/agents/frontend-dev.md` — Flowbite MCP + emil-design kullanan ön yüz agent'ı
- `.claude/agents/backend-dev.md` — FastAPI/Pillow odaklı arka uç agent'ı
- `.claude/agents/reviewer.md` — kod inceleme agent'ı

## Test stratejisi

- **pytest:** pad geometrisi (yatay/dikey/kare girdiler), kenar rengi hesabı, format dönüşümleri (HEIC→JPEG dahil), EXIF düzeltmesi, boyut/limit doğrulamaları, ZIP ucu
- **Frontend:** üretim derlemesi + temel akış kontrolü (upload → sonuç → indirme)

## Kapsam dışı (YAGNI)

- Kullanıcı hesabı / kimlik doğrulama
- Kalıcı arşiv, veritabanı
- Arka plan silme (background removal) — ileride ayrı özellik olarak eklenebilir
- Crop modu — sadece pad; talep gelirse sonra eklenir
