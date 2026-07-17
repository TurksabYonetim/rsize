# Premium Tasarım (v2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.
> **Bu plan bilinçli olarak satır-satır JSX içermez:** görsel detayın tek kaynağı `DESIGN.md` (v2)'dir. Her görev, DESIGN.md'nin ilgili bölümlerini birebir uygular; kopya metinleri DESIGN.md "Kopya bankası"ndan verbatim alınır. İşlevsel sözleşmeler (prop'lar, davranış) bu planda kesindir.

**Goal:** Rsize arayüzünü DESIGN.md v2'ye göre baştan premium seviyeye taşımak; işlevsellik birebir korunur.

**Tech Stack:** Mevcut React/Vite/Tailwind v4 + `@fontsource-variable/bricolage-grotesque` + `@phosphor-icons/react` (yeni bağımlılıklar).

## Global Constraints

- `DESIGN.md` bağlayıcı: token adları/değerleri, tipografi, radius kilidi, yerleşim aileleri, kopya bankası, YASAKLAR bölümü (em-dash sıfır, eyebrow yalnız hero rozeti, üç-eş-kart yok, `dark:` utility yok, el yapımı SVG ikon yok)
- Davranış değişmez: `lib/` dosyalarına, `api.js` mantığına, App.jsx'in durum makinesine (baslat/durdur/kartCikar/dosyaEkle/nesil) DOKUNULMAZ — yalnız görünüm/yerleşim değişir
- Her görev sonunda: `cd frontend && npx vitest run` → 15 passed; `npm run build` → temiz; commit
- Erişilebilirlik gerilemez (aria-*, focus ring'ler, klavye)
- Backend 8000 + Vite 5176 çalışır durumda; görsel üretim adımları çalışan API'yi kullanır

---

### Task 1: Tema temeli — tokenlar, fontlar, hareket bloğu

**Files:** Modify: `frontend/src/index.css`, `frontend/package.json` (dep ekleme), `frontend/src/main.jsx` (font importları)

- [ ] `npm install @fontsource-variable/bricolage-grotesque @phosphor-icons/react`
- [ ] `main.jsx`'e `import '@fontsource-variable/bricolage-grotesque'` ekle (inter importu index.css'te kalabilir ya da main'e taşınır — tek yerde olsun)
- [ ] `index.css`: `@theme` bloğundaki TÜM renk token değerlerini DESIGN.md tablolarına göre güncelle (adlar aynen korunur — bileşenler kırılmaz); `--font-display: 'Bricolage Grotesque Variable', var(--font-sans)` ekle; radius `--radius-base: 0.625rem` doğrula; hero yıkaması için `.hero-yikamasi` yardımcı sınıfı (radyal, `--t-brand-softer`); accordion geçişi için `.acordiyon-icerik` deseni; `@media (prefers-reduced-motion: reduce)` bloğu tüm animasyonları kapatır
- [ ] Karanlık tema değerleri DESIGN.md "Karanlık tema" bandına göre; her iki temada gövde kontrastı AA (spot kontrol: brand buton üstü metin)
- [ ] Doğrula + commit: `feat: v2 tema — prusya paleti, Bricolage display, hareket temeli`

### Task 2: Navbar + Hero split + sayfa iskeleti

**Files:** Create: `frontend/src/components/Navbar.jsx`; Modify: `frontend/src/App.jsx` (yalnız JSX yerleşimi), `frontend/src/components/Dropzone.jsx` (stil/kopya)

**Interfaces:** `Navbar` prop'suz; çapalar `#nasil-calisir`, `#sss`. App yerleşimi: `<Navbar/>` → `<main>` hero split (sol kopya, sağ `<Dropzone onFiles={dosyaEkle}/>`) → araç bölgesi (koşullu: `items.length > 0`) → placeholder yorumları T3 bölümleri için → `<DownloadBar .../>`.

- [ ] Navbar: DESIGN.md §mimari-1 (sticky, 64px, blur, tek satır); mobilde çapalar gizlenebilir (hamburger YOK, yalnız logo)
- [ ] Hero: §mimari-2 asimetrik split 7/5; kopya bankasından verbatim; rozet `rounded-full` tek eyebrow; `.hero-yikamasi` zemin; Dropzone hero sağ kartı olur (Phosphor `CloudArrowUp` ikonu, sürükleme durumunda ring + scale)
- [ ] Araç bölgesi mevcut bileşenleriyle hero altına taşınır (`id="arac"`); SettingsPanel/kart ızgarası/uyarı bloğu aynı sırada
- [ ] Doğrula + commit: `feat: v2 navbar ve split hero — canlı dropzone sağ kartta`

### Task 3: Alt bölümler + gerçek görseller

**Files:** Create: `frontend/src/components/NasilCalisir.jsx`, `frontend/src/components/NedenRsize.jsx`, `frontend/src/components/SSS.jsx`, `frontend/src/components/Footer.jsx`; Modify: `frontend/src/App.jsx` (bölümleri yerleştir); Create: `frontend/src/assets/ornek-once.jpg`, `ornek-sonra.png`, `ornek-bg-sonra.png`

- [ ] **Görsel üretimi (sahte görsel yasak):** scratch'te 800×533 gerçekçi bir ürün fotoğrafı kompozisyonu üret (PIL ile nötr gri fon + basit obje YETERSİZ değilse `https://picsum.photos/seed/rsize-urun/800/533` indir), sonra çalışan API'den geçir: `curl -F file=@... "localhost:8000/api/process?size=800&format=png"` → `ornek-sonra.png`; `remove_bg=true&bg=transparent` ile → `ornek-bg-sonra.png`; orijinali `ornek-once.jpg` olarak kaydet. Üçünü `src/assets/`e koy
- [ ] `NasilCalisir` (`id="nasil-calisir"`): §mimari-4 split akış; sol 3 fiil-başlıklı adım (kartsız, ince dikey çizgi), sağ önce/sonra (iki `<img>`, altlarında tek satır işlevsel altyazı; görsel üstüne bindirme yok)
- [ ] `NedenRsize`: §mimari-5 bento 1 büyük (damalı `.seffaf-zemin` üstünde `ornek-bg-sonra.png`) + 2 küçük (Phosphor ikonlu: `LockKey`, `Images`); kopya bankası başlıkları
- [ ] `SSS` (`id="sss"`): dar accordion, 5 soru (kopya bankası konuları; cevaplar 1-2 cümle, gerçek limit/dav ranış bilgileriyle); `<details>`/state tabanlı, ok ikonu Phosphor `CaretDown`, ease-out dönüş
- [ ] `Footer`: tek satır, kopya bankası metni
- [ ] Doğrula + commit: `feat: v2 alt bölümler — akış, bento, SSS, footer (gerçek görsellerle)`

### Task 4: Araç bölgesi rafinesi + ikon geçişi

**Files:** Modify: `frontend/src/components/SettingsPanel.jsx`, `FileCard.jsx`, `DownloadBar.jsx` (yalnız görünüm/ikon; prop ve davranış sözleşmeleri aynen)

- [ ] Üç bileşendeki TÜM el yapımı `<svg>`ler Phosphor eşdeğerleriyle değişir (İndir→`DownloadSimple`, ×→`X`, Başlat→`Play`, Durdur→`Stop`, glifler `aria-hidden` sarmalı kalkar, ikon+metin olur)
- [ ] SettingsPanel: yeni tema tokenlarıyla göz kontrolü; boyut/format birincil satır, kalite+arka plan ikincil satır hiyerarşisi; Segmented görünümü radius kilidine uyar
- [ ] FileCard/DownloadBar: yeni gölge/radius/rozet stilleri; durum akışı ve tüm koşullar birebir aynı
- [ ] Doğrula + commit: `feat: v2 araç bölgesi — Phosphor ikonlar ve rafine hiyerarşi`

### Task 5: Pre-flight + uçtan uca doğrulama

- [ ] Taste pre-flight (mekanik): `grep -rn "—\|–" frontend/src` → 0 eşleşme; `grep -rn "dark:" frontend/src` → 0; eyebrow sayımı ≤1; `grep -rn "<svg" frontend/src/components` → yalnız logo işareti; her iki temada (macOS görünüm değiştirerek veya DevTools emülasyonu talimatıyla) kontrast spot kontrolü raporlanır
- [ ] `npx vitest run` → 15 passed; `npm run build` → temiz; canlı: `curl -s localhost:5176 | grep title`
- [ ] Kalan değişiklik yoksa `git status --short` temiz; özet rapor
