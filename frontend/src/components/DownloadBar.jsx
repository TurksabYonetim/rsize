import { useState } from 'react'
import { Play, Stop } from '@phosphor-icons/react'
import { downloadZip } from '../lib/api'
import { bekleyenSayisi } from '../lib/batch'

const IKINCIL =
  'pressable box-border rounded-base border border-default-medium bg-neutral-primary-soft px-4 py-2.5 text-sm font-medium leading-5 text-body shadow-xs transition-colors duration-150 ease-out hover:bg-neutral-secondary-medium focus:outline-none focus:ring-4 focus:ring-brand-medium disabled:cursor-not-allowed disabled:opacity-50'
const BIRINCIL =
  'pressable box-border rounded-base border border-transparent bg-brand px-4 py-2.5 text-sm font-medium leading-5 text-white shadow-xs transition-colors duration-150 ease-out hover:bg-brand-strong focus:outline-none focus:ring-4 focus:ring-brand-medium disabled:cursor-not-allowed disabled:opacity-50'

export default function DownloadBar({ items, islemde, onBaslat, onDurdur, onTemizle }) {
  const [iniyor, setIniyor] = useState(false)
  const [hata, setHata] = useState(null)
  const hazir = items.filter((i) => i.status === 'hazır')
  const hatali = items.filter((i) => i.status === 'hata')
  const bekleyen = bekleyenSayisi(items)
  if (items.length === 0) return null

  const biten = hazir.length + hatali.length
  const yuzde = Math.round((biten / items.length) * 100)

  const zipIndir = async () => {
    setIniyor(true)
    setHata(null)
    try {
      await downloadZip(hazir.map((i) => i.resultId))
    } catch (e) {
      setHata(e.message)
    } finally {
      setIniyor(false)
    }
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30">
      <div className="mx-auto max-w-4xl px-4 pb-4">
        <div className="bar-in pointer-events-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-base border border-default bg-neutral-primary-soft/95 p-4 shadow-lifted backdrop-blur-sm">
          <div className="min-w-40 flex-1">
            <p className="mb-1.5 text-sm text-body" aria-live="polite">
              <span className="font-semibold tabular-nums text-heading">{bekleyen}</span>
              <span> bekliyor · </span>
              <span className="font-semibold tabular-nums text-heading">{hazir.length}</span>
              <span className="tabular-nums"> hazır / {items.length}</span>
              {hatali.length > 0 && (
                <span className="ms-2 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-fg-danger-strong">
                  {hatali.length} hata
                </span>
              )}
            </p>
            <div className="h-1 w-full max-w-64 rounded-full bg-neutral-quaternary">
              <div className="progress-fill h-1 rounded-full bg-brand" style={{ width: `${yuzde}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {hata && <span className="text-sm text-fg-danger">{hata}</span>}
            {!islemde && (
              <button type="button" onClick={onTemizle} className={IKINCIL}>
                Tümünü temizle
              </button>
            )}
            <button
              type="button"
              onClick={zipIndir}
              disabled={hazir.length === 0 || iniyor}
              className={IKINCIL}
            >
              {iniyor ? 'Hazırlanıyor…' : 'Tümünü indir (ZIP)'}
            </button>
            {islemde ? (
              <button
                type="button"
                onClick={onDurdur}
                className={`${IKINCIL} inline-flex items-center gap-1.5 text-fg-danger hover:bg-danger-soft hover:text-fg-danger-strong`}
              >
                <Stop size={16} weight="regular" aria-hidden="true" />
                Durdur
              </button>
            ) : (
              <button
                type="button"
                onClick={onBaslat}
                disabled={bekleyen === 0}
                className={`${BIRINCIL} inline-flex items-center gap-1.5`}
              >
                <Play size={16} weight="regular" aria-hidden="true" />
                Başlat ({bekleyen})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
