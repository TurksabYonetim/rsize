# Rsize — Görsel Sistem (v2 · Premium)

Bağlayıcı tasarım dokümanı. Her frontend değişikliği bu dokümana uyar; çelişki bulunursa önce bu doküman güncellenir.
Kaynak uygulama: `frontend/src/index.css` (`@theme` bloğu) — token adları oradaki adlarla birebir aynıdır.

## Tasarım okuması ve kadranlar

Herkese açık, ücretsiz fotoğraf aracı: landing + araç tek sayfa. Premium his sükûnetten gelir: cömert boşluk, güçlü tipografik kontrast, tek mürekkep vurgusu, amaçlı ve kısa hareket.
`DESIGN_VARIANCE: 6 · MOTION_INTENSITY: 4 · VISUAL_DENSITY: 3`

## Kimlik hikâyesi

**Cyanotype (mavi baskı).** Fotoğrafçılığın en eski baskı tekniği: prusya mavisi mürekkep, saf beyaz kâğıt. Rsize'ın tek vurgu rengi bu mürekkepten gelir; zemin kâğıt gibi nötrdür, renk yalnız eylemde ve durumda konuşur.

## Renk sistemi (OKLCH)

Tek vurgu: **prusya mürekkebi** (hue 252, koyu-doygun; klişe indigo/mor DEĞİL). Zeminler saf nötr (kroma ~0.002-0.006). Işık/karanlık tema `prefers-color-scheme` ile token düzeyinde değişir; bileşenlerde `dark:` utility KULLANILMAZ.

### Aydınlık tema
| Token | Değer | Rol |
|---|---|---|
| `--t-neutral-primary` | `oklch(0.99 0.002 252)` | Sayfa zemini (saf beyaza yakın, buz altı tonu) |
| `--t-neutral-primary-soft` | `oklch(1 0 0)` | Kart/panel yüzeyi |
| `--t-neutral-secondary` | `oklch(0.975 0.003 252)` | İkincil yüzey |
| `--t-neutral-secondary-medium` | `oklch(0.955 0.004 252)` | Girdi zemini |
| `--t-neutral-tertiary` | `oklch(0.93 0.005 252)` | Önizleme zemini |
| `--t-neutral-quaternary` | `oklch(0.885 0.006 252)` | Progress rayı |
| `--t-heading` | `oklch(0.18 0.02 252)` | Başlık mürekkebi (saf siyah değil) |
| `--t-body` | `oklch(0.38 0.02 252)` | Gövde |
| `--t-body-subtle` | `oklch(0.52 0.015 252)` | İkincil metin |
| `--t-brand` | `oklch(0.36 0.10 252)` | Prusya mürekkebi (birincil eylem) |
| `--t-brand-strong` | `oklch(0.30 0.09 252)` | Hover koyusu |
| `--t-brand-medium` | `oklch(0.80 0.05 252)` | Focus ring |
| `--t-brand-soft` | `oklch(0.92 0.025 252)` | Seçili yüzey |
| `--t-brand-softer` | `oklch(0.965 0.012 252)` | Vurgu zemini (hero yıkaması) |
| `--t-fg-brand` / `--t-fg-brand-strong` | `oklch(0.40 0.10 252)` / `oklch(0.32 0.09 252)` | Marka metni |
| Durum aileleri | success hue 165 · warning hue 65 · danger hue 25 | Mevcut token adları korunur (`--t-success-soft`, `--t-fg-danger-strong` …); kroma ≤ 0.12 |

### Karanlık tema
Zemin `oklch(0.16 0.015 252)` (mürekkep gecesi, saf siyah değil); yüzeyler 0.19-0.24 bandı; `--t-brand` karanlıkta `oklch(0.55 0.10 252)` + beyaz metin (4.84:1, AA ✓); hover `--t-brand-strong: oklch(0.48 0.10 252)` (6.53:1). Not: önceki taslaktaki `0.62 + beyaz` ikilisi AA'yı geçmez (3.63:1), kullanılmaz. Metin hiyerarşisi L: 0.93 / 0.75 / 0.60. Kontrast: gövde AA (4.5:1), başlıklar AAA hedefi — her iki temada.

### Kilitler
- **Tek vurgu:** Prusya dışında dekoratif renk yok. Durum renkleri yalnız gerçek durumda (hata/uyarı/başarı/işleniyor rozetleri).
- **Gradyan:** Yalnız hero'da tek, çok hafif radyal yıkama (`--t-brand-softer` → şeffaf). Başka gradyan yok; metin gradyanı yok; glow yok.

## Tipografi

| Rol | Font | Kural |
|---|---|---|
| Display/başlık | **Bricolage Grotesque Variable** (`@fontsource-variable/bricolage-grotesque`, latin-ext ✓) | `font-display`; ağırlık 600-700; `tracking-tight`; H1 `text-4xl sm:text-5xl lg:text-6xl leading-[1.05]`; bölüm başlıkları `text-2xl sm:text-3xl` |
| Gövde/UI | **Inter Variable** (mevcut) | `font-sans`; buton/rozet ağırlık 500-600 |

İki aile, başka font eklenmez. Vurgu aynı ailenin italik/bold'u ile; serif enjekte edilmez. Sayılar `tabular-nums`.

## Biçim sistemi

- **Radius kilidi:** `--radius-base: 0.625rem` (10px) — kart, buton, girdi, dropzone hepsi bu. Tam-pill yalnız rozetlerde (`rounded-full`). Karışık sistem yok.
- **Gölge:** `shadow-xs` varsayılan; kaldırılmış yüzeyde marka tonuna boyalı yumuşak gölge (`0 8px 30px -12px` marka %25). Saf siyah gölge yok.
- **Boşluk ritmi:** Bölümler `py-20 sm:py-28`; konteyner `max-w-5xl mx-auto px-4 sm:px-6`. Araç bölgesi aynı hizada.
- **Kart disiplini:** Kart yalnız gerçek hiyerarşi taşıyorsa (dosya kartı, bento hücresi, dropzone). Metin bölümleri kartsız, boşlukla ayrılır.

## Hareket (emil-design · MOTION 4)

- Yalnız `transform`/`opacity`; 150-250ms; easing `cubic-bezier(0.22, 1, 0.36, 1)` ve `ease-out`. Tek istisna: SSS akordiyonunun aç/kapa geçişi `grid-template-rows` kullanabilir (küçük, tekil içerik; modern standart teknik) ve `prefers-reduced-motion` altında kapanır.
- Envanter: kart girişi (`card-in`), dropzone sürükleme durumu (ring + `scale-[1.01]`), `pressable` (`active:scale-[0.985]`), accordion açılışı, progress geçişleri. **Scroll-tetiklemeli animasyon, marquee, parallax YOK.**
- Tümü `prefers-reduced-motion: reduce` altında kapanır (index.css'te tek `@media` bloğu).

## İkonlar

`@phosphor-icons/react`, `weight="regular"`, 16-20px. **El yapımı SVG ikon yasak.** Tek istisna: Rsize logo işareti (basit geometrik, mevcut kare motifi).

## Sayfa mimarisi (yerleşim aileleri — aile tekrarı yasak)

| # | Bölüm | Aile | Not |
|---|---|---|---|
| 1 | Navbar | sticky bar | 64px, blur zemin, tek satır: logo + "Nasıl çalışır" + "SSS" çapaları |
| 2 | Hero + Araç | **asimetrik split (7/5)** | Sol: rozet + H1 + alt metin; sağ: CANLI dropzone kartı (sahte görsel değil, çalışan bileşen). Mobilde dikey yığın. Üst boşluk ≤ `pt-24` |
| 3 | Araç bölgesi | app zone | Dosya varken: ayar barı + kart ızgarası + alt araç çubuğu. Mevcut işlevsellik birebir |
| 4 | Nasıl çalışır | **split akış** | Sol: 3 dikey adım (kartsız, ince dikey çizgiyle bağlı, fiil başlıklar); sağ: GERÇEK önce/sonra görseli (uygulamanın kendi API'siyle üretilir, `src/assets/`) |
| 5 | Neden Rsize | **asimetrik bento (1 büyük + 2 küçük)** | Büyük hücre: damalı şeffaf zeminde arka plan silme örneği (gerçek çıktı); küçükler: gizlilik, format. Hücre sayısı = içerik sayısı, boş hücre yok |
| 6 | SSS | dar accordion | `max-w-2xl`, 5 soru, tek açık öğe |
| 7 | Footer | minimal bar | Tek satır telif + gizlilik cümlesi |

**Eyebrow bütçesi:** Yalnız hero rozeti (1 adet). Diğer bölümlerde eyebrow yok; başlık yeter.

## Kopya bankası (Türkçe, tam imlâ, em-dash yasak)

- Hero rozeti: `Kayıt yok · fotoğraflar 1 saat içinde silinir`
- H1: `Her fotoğraf, tam kare.`
- Alt metin: `Toplu yükleyin: kısa kenar, fotoğrafın kendi kenar rengiyle dolgulansın; isterseniz arka planı da silin.`
- Dropzone: `Fotoğrafları buraya bırakın` / `veya seçmek için tıklayın` / mevcut format satırı
- Adım başlıkları (numara/`Adım N` etiketi YOK): `Yükleyin` · `Ayarlayın` · `İndirin` — her birinin altında ≤12 kelimelik tek cümle
- Bento başlıkları: `Arka plan, tek dokunuşla` / `Sunucuda iz yok` / `HEIC dahil her format`
- SSS: formatlar · 50 MB/100 dosya limiti · gizlilik (1 saat) · arka plan silme kalitesi (Hızlı/Yüksek) · şeffaf çıktı
- Footer: `© 2026 Rsize. Fotoğraflarınız sunucuda en fazla bir saat kalır, hesap gerekmez.`

## Yasaklar (AI-tell denetimi — her incelemede kontrol edilir)

Em-dash (`—`, `–`) sıfır tolerans, kopya dahil · mor/AI-indigo, neon glow yok · üç-eş-kart satırı yok · bölüm numarası eyebrow'u yok (`01 ·` vb.) · scroll ipucu yok · sahte div-ekran görüntüsü yok (gerçek bileşen veya gerçek görsel) · dekoratif durum noktası yok · versiyon rozeti yok · sahte hassas sayı yok · `Adım 1/2/3` etiketi yok · orta nokta `·` satır başına en fazla 1 · görsel üstüne bindirilmiş etiket pili yok.

## Erişilebilirlik

Mevcut kazanımlar korunur ve gerilemez: `aria-live` sayaç, `aria-label`lı ×, `role="group"` seçiciler, `focus-visible:ring-4 ring-brand-medium`, klavyeyle tam kullanım. Buton kontrastı WCAG AA; her iki temada denetlenir.
