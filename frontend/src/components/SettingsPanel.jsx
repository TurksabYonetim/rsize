import { useState } from 'react'
import { boyutKisitla } from '../lib/boyut'

const BOYUTLAR = [512, 1080, 2048]
const FORMATLAR = [
  ['jpeg', 'JPEG'],
  ['png', 'PNG'],
  ['webp', 'WebP'],
]
const ZEMINLER = [
  ['white', 'Beyaz'],
  ['color', 'Renk'],
  ['transparent', 'Şeffaf'],
]

function Segmented({ label, options, value, onSelect, disabled, cols }) {
  return (
    <div>
      <span className="mb-2.5 block text-sm font-medium text-heading">{label}</span>
      <div
        role="group"
        aria-label={label}
        className={`grid w-full overflow-hidden rounded-base border border-default-medium bg-neutral-secondary-medium shadow-xs ${cols}`}
      >
        {options.map(([deger, etiket]) => {
          const secili = value === deger
          return (
            <button
              key={deger}
              type="button"
              disabled={disabled}
              aria-pressed={secili}
              onClick={() => onSelect(deger)}
              className={`pressable px-2 py-2 text-sm font-medium transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-medium disabled:cursor-not-allowed disabled:text-fg-disabled ${
                secili
                  ? 'bg-brand text-white'
                  : 'text-body hover:bg-neutral-tertiary-medium hover:text-heading'
              }`}
            >
              {etiket}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function SettingsPanel({ settings, onChange, disabled }) {
  const ozel = !BOYUTLAR.includes(settings.size)
  // Yazım sırasında serbest taslak; null = settings.size gösterilir.
  const [boyutTaslak, setBoyutTaslak] = useState(null)

  const boyutOnayla = () => {
    onChange({ ...settings, size: boyutKisitla(boyutTaslak ?? settings.size, settings.size) })
    setBoyutTaslak(null)
  }

  return (
    <section
      aria-label="İşleme ayarları"
      className="space-y-5 rounded-base border border-default bg-neutral-primary-soft p-4 shadow-xs sm:p-5"
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Segmented
          label="Çıktı boyutu"
          options={[...BOYUTLAR.map((b) => [b, `${b}`]), ['ozel', 'Özel']]}
          value={ozel ? 'ozel' : settings.size}
          onSelect={(deger) => onChange({ ...settings, size: deger === 'ozel' ? 1500 : deger })}
          disabled={disabled}
          cols="grid-cols-4"
        />
        <Segmented
          label="Format"
          options={FORMATLAR}
          value={settings.format}
          onSelect={(deger) => onChange({ ...settings, format: deger })}
          disabled={disabled}
          cols="grid-cols-3"
        />
      </div>

      {ozel && (
        <div className="card-in max-w-48">
          <label htmlFor="ozel-boyut" className="mb-2.5 block text-sm font-medium text-heading">
            Özel boyut (piksel)
          </label>
          <input
            id="ozel-boyut"
            type="number"
            min="64"
            max="8192"
            disabled={disabled}
            value={boyutTaslak ?? settings.size}
            onChange={(e) => setBoyutTaslak(e.target.value)}
            onBlur={boyutOnayla}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
            className="block w-full rounded-base border border-default-medium bg-neutral-secondary-medium px-3 py-2 text-sm text-heading shadow-xs focus:border-brand focus:ring-brand disabled:cursor-not-allowed disabled:text-fg-disabled"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-default pt-4 sm:pt-5">
        <div className="min-w-40 flex-1 sm:max-w-56">
          <label htmlFor="kalite" className="mb-2 flex items-center justify-between text-sm font-normal text-body">
            Kalite
            <span className="tabular-nums text-body-subtle">{settings.quality}</span>
          </label>
          <input
            id="kalite"
            type="range"
            min="50"
            max="100"
            disabled={disabled}
            value={settings.quality}
            onChange={(e) => onChange({ ...settings, quality: Number(e.target.value) })}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-neutral-quaternary accent-(--color-brand) disabled:cursor-not-allowed"
          />
        </div>

        <label className="inline-flex cursor-pointer items-center">
          <input
            type="checkbox"
            checked={settings.removeBg}
            disabled={disabled}
            onChange={(e) => onChange({ ...settings, removeBg: e.target.checked })}
            className="peer sr-only"
          />
          <div className="peer relative h-5 w-9 rounded-full bg-neutral-quaternary transition-colors duration-200 ease-out after:absolute after:start-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-brand peer-checked:after:translate-x-full peer-focus-visible:ring-4 peer-focus-visible:ring-brand-medium" />
          <span className="ms-3 select-none text-sm font-normal text-body">Arka planı sil</span>
        </label>

        {settings.removeBg && (
          <div className="card-in flex flex-wrap items-center gap-x-4 gap-y-3">
            <div
              role="group"
              aria-label="Yeni arka plan"
              className="grid grid-cols-3 overflow-hidden rounded-base border border-default-medium bg-neutral-secondary-medium shadow-xs"
            >
              {ZEMINLER.map(([deger, etiket]) => {
                const secili = settings.bgMode === deger
                return (
                  <button
                    key={deger}
                    type="button"
                    disabled={disabled}
                    aria-pressed={secili}
                    onClick={() => onChange({ ...settings, bgMode: deger })}
                    className={`pressable px-3 py-1.5 text-sm font-medium transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-medium disabled:cursor-not-allowed disabled:text-fg-disabled ${
                      secili
                        ? 'bg-brand text-white'
                        : 'text-body hover:bg-neutral-tertiary-medium hover:text-heading'
                    }`}
                  >
                    {etiket}
                  </button>
                )
              })}
            </div>
            {settings.bgMode === 'color' && (
              <input
                type="color"
                value={settings.bgColor}
                disabled={disabled}
                onChange={(e) => onChange({ ...settings, bgColor: e.target.value })}
                aria-label="Arka plan rengi"
                className="card-in h-8 w-12 cursor-pointer rounded-base border border-default-medium bg-neutral-secondary-medium"
              />
            )}
            {settings.bgMode === 'transparent' && settings.format === 'jpeg' && (
              <span className="card-in text-xs text-fg-warning">
                JPEG şeffaflık desteklemez, beyaz kullanılacak
              </span>
            )}
            <span className="ms-2 text-sm font-medium text-heading">Kalite modu:</span>
            <div
              role="group"
              aria-label="Kalite modu"
              className="grid grid-cols-2 overflow-hidden rounded-base border border-default-medium bg-neutral-secondary-medium shadow-xs"
            >
              {[
                ['fast', 'Hızlı (önerilen)'],
                ['quality', 'Yüksek kalite (yavaş)'],
              ].map(([deger, etiket]) => {
                const secili = (settings.bgModel || 'fast') === deger
                return (
                  <button
                    key={deger}
                    type="button"
                    disabled={disabled}
                    aria-pressed={secili}
                    onClick={() => onChange({ ...settings, bgModel: deger })}
                    className={`pressable px-3 py-1.5 text-sm font-medium transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-medium disabled:cursor-not-allowed disabled:text-fg-disabled ${
                      secili
                        ? 'bg-brand text-white'
                        : 'text-body hover:bg-neutral-tertiary-medium hover:text-heading'
                    }`}
                  >
                    {etiket}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
