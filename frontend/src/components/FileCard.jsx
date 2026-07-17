import { useEffect, useState } from 'react'
import { DownloadSimple, X } from '@phosphor-icons/react'

const ROZET = {
  bekliyor:   'bg-neutral-secondary-medium text-body-subtle',
  kuyrukta:   'bg-neutral-secondary-medium text-body',
  yükleniyor: 'bg-brand-softer text-fg-brand-strong',
  işleniyor:  'bg-warning-soft text-fg-warning',
  hazır:      'bg-success-soft text-fg-success-strong',
  hata:       'bg-danger-soft text-fg-danger-strong',
}

export default function FileCard({ item, onRemove }) {
  // StrictMode effect'leri iki kez çalıştırır; URL'yi effect içinde üretip
  // cleanup'ta iptal etmek önizlemenin geçersiz URL'de kalmasını önler.
  const [onizleme, setOnizleme] = useState(null)
  useEffect(() => {
    if (!item.file.type.startsWith('image/')) return undefined
    const url = URL.createObjectURL(item.file)
    setOnizleme(url)
    return () => URL.revokeObjectURL(url)
  }, [item.file])

  const gorsel = item.status === 'hazır' ? `/api/result/${item.resultId}` : onizleme
  const etiket =
    item.status === 'hazır'
      ? 'Hazır'
      : item.status === 'hata'
        ? 'Hata'
        : item.status === 'işleniyor'
          ? item.removeBg ? 'Arka plan siliniyor' : 'İşleniyor'
          : item.status === 'yükleniyor'
            ? 'Yükleniyor'
            : item.status === 'kuyrukta'
              ? 'Kuyrukta'
              : 'Bekliyor'

  return (
    <div className="card-in overflow-hidden rounded-base border border-default bg-neutral-primary-soft shadow-xs">
      <div className={`relative flex aspect-square items-center justify-center overflow-hidden ${item.seffaf && item.status === 'hazır' ? 'seffaf-zemin' : 'bg-neutral-tertiary'}`}>
        {item.status === 'bekliyor' && onRemove && (
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            aria-label="Listeden çıkar"
            className="pressable absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-base border border-default bg-neutral-primary-soft/90 text-body shadow-xs backdrop-blur-sm transition-colors duration-150 ease-out hover:bg-danger-soft hover:text-fg-danger-strong focus:outline-none focus:ring-2 focus:ring-brand-medium"
          >
            <X size={14} weight="regular" aria-hidden="true" />
          </button>
        )}
        {gorsel ? (
          <img src={gorsel} alt={item.file.name} className="h-full w-full object-contain" />
        ) : (
          <span className="px-3 text-center text-xs text-body-subtle">Önizleme yok</span>
        )}
      </div>
      <div className="space-y-2 p-3">
        <p className="truncate text-sm font-medium text-heading" title={item.file.name}>
          {item.file.name}
        </p>
        <div className="flex items-center justify-between gap-2">
          <span className={`truncate rounded-full px-2 py-0.5 text-xs font-medium ${ROZET[item.status]}`}>
            {etiket}
          </span>
          {item.status === 'hazır' && (
            <a
              href={`/api/result/${item.resultId}`}
              download
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-fg-brand transition-colors duration-150 ease-out hover:text-fg-brand-strong hover:underline"
            >
              <DownloadSimple size={14} weight="regular" aria-hidden="true" />
              İndir
            </a>
          )}
        </div>
        {(item.status === 'yükleniyor' || item.status === 'işleniyor') && (
          <div className="h-1 w-full overflow-hidden rounded-full bg-neutral-quaternary">
            {item.status === 'işleniyor' ? (
              <div className="progress-indeterminate h-1 rounded-full bg-brand" />
            ) : (
              <div className="progress-fill h-1 rounded-full bg-brand" style={{ width: `${item.progress}%` }} />
            )}
          </div>
        )}
        {item.status === 'hata' && (
          <p className="text-xs text-fg-danger">{item.error}</p>
        )}
      </div>
    </div>
  )
}
