import { useState } from 'react'
import { CaretDown } from '@phosphor-icons/react'

const SORULAR = [
  {
    soru: 'Hangi dosya formatlarını destekliyor?',
    cevap:
      'Girdi olarak JPEG, PNG, WebP, HEIC/HEIF, AVIF, TIFF, BMP ve GIF (ilk kareden) kabul edilir; çıktı formatını JPEG, PNG veya WebP olarak seçersiniz.',
  },
  {
    soru: 'Dosya ve parti sınırı nedir?',
    cevap: 'Dosya başına en fazla 50 MB, tek seferde en fazla 100 dosya yükleyebilirsiniz.',
  },
  {
    soru: 'Fotoğraflarım ne kadar süre saklanır?',
    cevap:
      'Hesap oluşturmanız gerekmez; yüklenen ve işlenen dosyalar sunucuda en fazla bir saat kalır, ardından otomatik olarak silinir.',
  },
  {
    soru: 'Arka plan silme kalite modları arasındaki fark nedir?',
    cevap:
      'Hızlı mod isnet modelini kullanır ve saniyeler içinde sonuç verir; Yüksek kalite modu BiRefNet ile daha hassas kenarlar üretir ama biraz daha uzun sürer.',
  },
  {
    soru: 'Şeffaf arka planlı çıktı nasıl alırım?',
    cevap:
      'Arka planı sildikten sonra çıktı formatı olarak PNG veya WebP seçin; JPEG şeffaflığı desteklemediğinden bu formatta arka plan otomatik olarak beyaz yapılır.',
  },
]

// Dar accordion, tek açık öğe (DESIGN.md §mimari-6). Flowbite accordion
// yapısından uyarlandı; JS init yerine React state ve .acordiyon-icerik
// grid-template-rows geçişi kullanılır (DESIGN.md §Hareket istisnası).
export default function SSS() {
  const [acikIndex, setAcikIndex] = useState(0)

  return (
    <section id="sss" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-heading sm:text-3xl">
          Sıkça sorulan sorular
        </h2>
        <div className="mt-10 divide-y divide-default overflow-hidden rounded-base border border-default">
          {SORULAR.map((s, i) => {
            const acik = acikIndex === i
            const soruId = `sss-soru-${i}`
            const cevapId = `sss-cevap-${i}`
            return (
              <div key={s.soru}>
                <h3>
                  <button
                    type="button"
                    id={soruId}
                    onClick={() => setAcikIndex(acik ? -1 : i)}
                    aria-expanded={acik}
                    aria-controls={cevapId}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-heading transition-colors duration-150 ease-out hover:bg-neutral-secondary-medium focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-medium"
                  >
                    <span>{s.soru}</span>
                    <CaretDown
                      weight="regular"
                      size={16}
                      aria-hidden="true"
                      className={`sss-ok shrink-0 text-body-subtle transition-transform duration-200 ease-out ${acik ? 'rotate-180' : ''}`}
                    />
                  </button>
                </h3>
                <div
                  id={cevapId}
                  role="region"
                  aria-labelledby={soruId}
                  aria-hidden={!acik}
                  className={`acordiyon-icerik ${acik ? 'acordiyon-icerik-acik' : ''}`}
                >
                  <div>
                    <p className="px-5 pb-4 text-sm leading-6 text-body">{s.cevap}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
