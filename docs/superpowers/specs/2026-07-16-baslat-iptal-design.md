# Rsize — Başlat Tuşu ve İptal Akışı Tasarımı

**Tarih:** 2026-07-16
**Durum:** Onaylandı (kullanıcı onayı alındı)
**Kapsam:** Yalnız frontend — backend API'ye dokunulmaz.

## Amaç

Dosyalar bırakılınca otomatik işlenmesin: önce `bekliyor` durumunda listelensin, kullanıcı **▶ Başlat** ile partiyi başlatsın. Başlamadan önce tekil çıkarma (×) ve **Tümünü temizle**; işlem sürerken **■ Durdur** (bekleyenler iptal, devam edenler tamamlanır).

## Onaylanan kararlar

| Karar | Seçim |
|---|---|
| Başlatma | Otomatik başlama kaldırılır; `bekliyor` durumu eklenir; **▶ Başlat (N)** butonu bekleyen sayısıyla, bekleyen yoksa devre dışı |
| Tekil iptal | × butonu yalnız `bekliyor` kartlarının sağ üst köşesinde; kartı listeden çıkarır ve 100'lük parti limitinden düşer |
| Toplu temizlik | **Tümünü temizle** işlem yokken aktif; tüm kartları (hazır/hata dahil) listeden kaldırır |
| Durdur | **■ Durdur** işlem sürerken görünür; `kuyrukta` bekleyen görevler çalışmadan `bekliyor`'a geri döner (tekrar Başlat'la sürdürülebilir); o an `yükleniyor`/`işleniyor` olanlar tamamlanır |
| Ayar kilidi | Ayarlar yalnız işlem sürerken kilitli (mevcut davranış); Başlat öncesi serbest |
| Yaklaşım | A: yalnız frontend durum makinesi + nesil sayacı (XHR abort ve backend iptali YOK — devam eden istek saniyelerle ölçülüyor) |

## Durum makinesi

`bekliyor` → (Başlat) `kuyrukta` → `yükleniyor` → `işleniyor` → `hazır` | `hata`
- Durdur: `kuyrukta` → `bekliyor` (geri)
- × (yalnız `bekliyor`): kart listeden çıkar
- `hata` kartları Başlat'a tekrar basılınca yeniden DENENMEZ (mevcut davranış: hata terminal durumdur; kullanıcı × olmadan hata kartını temizlemek isterse Tümünü temizle kullanır)

## Teknik tasarım

- **Nesil sayacı:** `nesilRef = useRef(0)`. Başlat, `bekliyor` kartlarını `kuyrukta` yapar ve her görevi o anki nesil değeriyle `queue`'ya atar. Durdur `nesilRef.current += 1` yapar ve `kuyrukta` durumundakileri `bekliyor`'a çevirir. Görev thunk'ı çalışmaya başlarken yakaladığı nesil ≠ güncel nesil ise upload yapmadan çözülür (kart zaten `bekliyor`'a dönmüştür).
- **İptal mantığı saf fonksiyona çıkarılır** (vitest için): `frontend/src/lib/batch.js` — `export function gorevCalistirilmali(gorevNesli, guncelNesil)` benzeri minimal yardımcı(lar) + Başlat/Durdur durum geçişlerini hesaplayan saf fonksiyonlar (`baslatGecisi(items)`, `durdurGecisi(items)`).
- **Ayar damgalama:** `removeBg`/`seffaf` alanları item'a artık Başlat anında yazılır (dosya ekleme anında değil) — kullanıcı bekleyen dosyalar dururken ayarı değiştirebildiği için doğru davranış budur.
- **uyari (100 limit) mantığı değişmez;** × ile çıkarma `toplam` sayacını azaltır.

## Arayüz

- **FileCard:** `bekliyor` rozeti (nötr stil); sağ üst köşede × (yalnız bekliyor; `pressable`, ease-out, erişilebilir `aria-label="Listeden çıkar"`).
- **DownloadBar** araç çubuğuna dönüşür: sol tarafta sayaç metni ("N bekliyor · M hazır / T"), sağda işlem yokken `[Tümünü temizle] [▶ Başlat (N)]`, işlem sürerken `[■ Durdur]`. Stil: DESIGN.md token'ları (`bg-brand` birincil Başlat, nötr Temizle, dikkat rengi Durdur), `dark:` utility yok.
- Türkçe metinler tam imlâ; ZIP indirme davranışı değişmez.

## Test stratejisi

- **vitest:** `batch.js` saf fonksiyonları — Başlat geçişi (yalnız bekliyor→kuyrukta), Durdur geçişi (yalnız kuyrukta→bekliyor; yükleniyor/işleniyor/hazır/hata dokunulmaz), nesil karşılaştırması.
- Mevcut 7 vitest + build yeşil kalır; canlı duman testi: bırak → ×'le birini çıkar → Başlat → Durdur → tekrar Başlat → ZIP.

## Kapsam dışı (YAGNI)

- Devam eden XHR'nin abort edilmesi, backend iptal ucu
- Hata kartlarını otomatik yeniden deneme, tekil "yeniden dene" butonu
- Sürükle-sırala, parti önceliklendirme
