import { useEffect, useRef, useState } from 'react'
import Navbar from './components/Navbar'
import Dropzone from './components/Dropzone'
import SettingsPanel from './components/SettingsPanel'
import FileCard from './components/FileCard'
import DownloadBar from './components/DownloadBar'
import NasilCalisir from './components/NasilCalisir'
import NedenRsize from './components/NedenRsize'
import SSS from './components/SSS'
import Footer from './components/Footer'
import { createQueue } from './lib/queue'
import { uploadFile } from './lib/api'
import { baslatGecisi, durdurGecisi, gorevCalistirilmali } from './lib/batch'

const MAX_FILES = 100
const MAX_BYTES = 50 * 1024 * 1024

export default function App() {
  const [items, setItems] = useState([])
  const [settings, setSettings] = useState({
    size: 1080,
    format: 'jpeg',
    quality: 90,
    removeBg: false,
    bgMode: 'white',
    bgColor: '#F5F5F5',
    bgModel: 'fast',
  })
  const [uyari, setUyari] = useState(null)
  const queue = useRef(createQueue(6))
  const settingsRef = useRef(settings)
  useEffect(() => { settingsRef.current = settings }, [settings])
  const itemsRef = useRef(items)
  useEffect(() => { itemsRef.current = items }, [items])
  const nesilRef = useRef(0)

  const guncelle = (id, degisim) =>
    setItems((onceki) => onceki.map((it) => (it.id === id ? { ...it, ...degisim } : it)))

  // Yan etkiler (upload başlatma) setItems updater'ının DIŞINDA kalmalı:
  // React StrictMode updater'ı iki kez çağırır, içeride başlatılan upload çiftlenir.
  const toplam = useRef(0)

  const dosyaEkle = (dosyalar) => {
    const kalanYer = Math.max(0, MAX_FILES - toplam.current)
    if (dosyalar.length > kalanYer) {
      setUyari(`Tek seferde en fazla ${MAX_FILES} dosya işlenebilir; ${dosyalar.length - kalanYer} dosya alınmadı.`)
    } else {
      setUyari(null)
    }
    const yeniler = dosyalar.slice(0, kalanYer).map((file) => ({
      id: crypto.randomUUID(),
      file,
      progress: 0,
      status: file.size > MAX_BYTES ? 'hata' : 'bekliyor',
      error: file.size > MAX_BYTES ? 'Dosya 50 MB sınırını aşıyor' : null,
    }))
    toplam.current += yeniler.length
    setItems((onceki) => [...onceki, ...yeniler])
  }

  const baslat = () => {
    const nesil = nesilRef.current
    const ayar = { ...settingsRef.current }
    const damga = {
      removeBg: ayar.removeBg,
      seffaf: ayar.removeBg && ayar.bgMode === 'transparent' && ayar.format !== 'jpeg',
    }
    const secilenler = itemsRef.current.filter((i) => i.status === 'bekliyor')
    if (secilenler.length === 0) return
    setItems((onceki) => baslatGecisi(onceki, damga, secilenler.map((i) => i.id)))
    for (const item of secilenler) {
      queue.current(() => {
        // Durdur'a basıldıysa nesil eskimiştir: upload yapmadan vazgeç (kart bekliyor'a döndü)
        if (!gorevCalistirilmali(nesil, nesilRef.current)) return Promise.resolve(null)
        if (itemsRef.current.find((i) => i.id === item.id)?.status !== 'kuyrukta') return Promise.resolve(null)
        guncelle(item.id, { status: 'yükleniyor' })
        return uploadFile(item.file, ayar, (p) =>
          guncelle(item.id, p >= 100 ? { progress: 100, status: 'işleniyor' } : { progress: p }),
        )
      })
        .then((res) => { if (res) guncelle(item.id, { status: 'hazır', resultId: res.id }) })
        .catch((err) => guncelle(item.id, { status: 'hata', error: err.message }))
    }
  }

  const durdur = () => {
    nesilRef.current += 1
    setItems((onceki) => durdurGecisi(onceki))
  }

  const kartCikar = (id) => {
    if (!itemsRef.current.some((it) => it.id === id)) return
    setItems((onceki) => onceki.filter((it) => it.id !== id))
    itemsRef.current = itemsRef.current.filter((it) => it.id !== id)
    toplam.current = Math.max(0, toplam.current - 1)
  }

  const tumunuTemizle = () => {
    setItems([])
    toplam.current = 0
    setUyari(null)
  }

  const islemde = items.some(
    (i) => i.status === 'kuyrukta' || i.status === 'yükleniyor' || i.status === 'işleniyor',
  )

  return (
    <div
      className={`min-h-screen bg-neutral-primary font-sans text-body antialiased ${
        items.length > 0 ? 'pb-32 sm:pb-28' : ''
      }`}
    >
      <Navbar />

      <main>
        <section className="hero-yikamasi">
          <div className="mx-auto max-w-5xl px-4 pb-20 pt-16 sm:px-6 sm:pb-28 sm:pt-20 lg:pt-24">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-fg-brand-strong">
                  Kayıt yok · fotoğraflar 1 saat içinde silinir
                </span>
                <h1 className="mt-5 text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight text-heading sm:text-5xl lg:text-6xl">
                  Her fotoğraf, tam kare.
                </h1>
                <p className="mt-5 max-w-lg text-pretty text-base leading-7 text-body sm:text-lg sm:leading-8">
                  Toplu yükleyin: kısa kenar, fotoğrafın kendi kenar rengiyle dolgulansın; isterseniz arka planı da silin.
                </p>
              </div>
              <div className="lg:col-span-5">
                <Dropzone onFiles={dosyaEkle} />
              </div>
            </div>
          </div>
        </section>

        {items.length > 0 && (
          <section id="arac" className="mx-auto max-w-4xl space-y-5 px-4 pt-10 sm:pt-12">
            <SettingsPanel settings={settings} onChange={setSettings} disabled={islemde} />
            {uyari && (
              <div
                className="card-in rounded-base border border-warning-subtle bg-warning-soft px-4 py-3 text-sm text-fg-warning"
                role="alert"
              >
                {uyari}
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item) => <FileCard key={item.id} item={item} onRemove={kartCikar} />)}
            </div>
          </section>
        )}

        <NasilCalisir />
        <NedenRsize />
        <SSS />
      </main>

      <Footer />

      <DownloadBar items={items} islemde={islemde} onBaslat={baslat} onDurdur={durdur} onTemizle={tumunuTemizle} />
    </div>
  )
}
