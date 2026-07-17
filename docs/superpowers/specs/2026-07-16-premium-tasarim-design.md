# Rsize — Premium Tasarım (v2) Spec

**Tarih:** 2026-07-16 · **Durum:** Onaylandı · **Kapsam:** Yalnız frontend görünümü; işlevsellik (parti akışı, kalite modu, limitler, ZIP) birebir korunur.

## Onaylanan kararlar

| Karar | Seçim |
|---|---|
| Yön | Baştan premium tasarım; **"Araç önce, güven altta"** tek sayfa (yaklaşım A) |
| Hedef kitle | Herkese açık ücretsiz araç; landing hissi + araç aynı sayfada |
| AI-tell yasağı | Kullanıcı şartı: "yapay zekâ yaptığı anlaşılmasın" → DESIGN.md'deki yasaklar bölümü bağlayıcı |
| Merkez doküman | **`DESIGN.md` (v2)** önce yazıldı; tüm görevler ona uyar, incelemeler ona karşı denetler |
| Kimlik | Cyanotype hikâyesi: prusya mürekkebi (hue 252) tek vurgu + saf nötr zemin; Bricolage Grotesque display + Inter gövde; radius 10px kilidi |
| Sayfa kurgusu | Navbar → Hero(split, canlı dropzone) → Araç bölgesi → Nasıl çalışır(split akış + gerçek önce/sonra) → Neden Rsize(bento 1+2) → SSS(accordion) → Footer |
| Görseller | Sahte görsel yasak; önce/sonra ve bento örnekleri **uygulamanın kendi API'siyle** üretilir |
| İkonlar | @phosphor-icons/react; el yapımı SVG yasak (logo işareti hariç) |
| Hareket | MOTION 4: mevcut mikro etkileşimler + dropzone/accordion geçişleri; scroll animasyonu yok; reduced-motion desteği |
| Doğrulama | vitest 15 + build yeşil kalır; taste pre-flight kontrol listesi final incelemede koşulur; canlı görsel onay kullanıcıyla |

Ayrıntılar DESIGN.md'dedir; bu spec yalnız kapsam ve karar kaydıdır.
