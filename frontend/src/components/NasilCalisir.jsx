import onceGorsel from '../assets/ornek-once.jpg'
import sonraGorsel from '../assets/ornek-sonra.jpg'

const ADIMLAR = [
  {
    baslik: 'Yükleyin',
    aciklama: 'Fotoğrafları sürükleyip bırakın veya dosya seçiciyle ekleyin, tek seferde 100 dosyaya kadar.',
  },
  {
    baslik: 'Ayarlayın',
    aciklama: 'Hedef boyutu ve çıktı formatını seçin, isterseniz arka planı da kaldırın.',
  },
  {
    baslik: 'İndirin',
    aciklama: 'Her dosyayı tek tek indirin veya hazır olanları tek ZIP olarak toplu alın.',
  },
]

// Split akış: sol kartsız dikey adım listesi, sağ gerçek önce/sonra görseli
// (DESIGN.md §mimari-4). Görseller uygulamanın kendi /api/process ucundan üretildi.
export default function NasilCalisir() {
  return (
    <section id="nasil-calisir" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-heading sm:text-3xl">
          Nasıl çalışır
        </h2>
        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <div className="relative">
              <div className="absolute bottom-2 left-[5px] top-2 w-px bg-default" aria-hidden="true" />
              <ol className="space-y-10">
                {ADIMLAR.map((adim) => (
                  <li key={adim.baslik} className="relative pl-8">
                    <span
                      className="absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 border-brand bg-neutral-primary"
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-lg font-semibold text-heading">{adim.baslik}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-body">{adim.aciklama}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="grid grid-cols-2 gap-4">
              <figure>
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-base border border-default bg-neutral-tertiary">
                  <img
                    src={onceGorsel}
                    alt="İşlem öncesi dikdörtgen fotoğraf"
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </div>
                <figcaption className="mt-2 text-xs text-body-subtle">
                  Önce: orijinal 800×533 fotoğraf
                </figcaption>
              </figure>
              <figure>
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-base border border-default bg-neutral-tertiary">
                  <img
                    src={sonraGorsel}
                    alt="İşlem sonrası kare fotoğraf"
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </div>
                <figcaption className="mt-2 text-xs text-body-subtle">
                  Sonra: 800×800 kare, kenar rengiyle dolgulanmış çıktı
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
