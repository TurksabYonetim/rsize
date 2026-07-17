# Başlat Tuşu ve İptal Akışı Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dosyalar bırakılınca `bekliyor` durumunda listelensin; ▶ Başlat ile işlensin; × ile tekil çıkarma, Tümünü temizle ve ■ Durdur (nesil sayacıyla) eklensin.

**Architecture:** Yalnız frontend. Saf geçiş fonksiyonları `lib/batch.js`'te (vitest'li); App.jsx başlat/durdur/çıkar eylemlerini yönetir; DownloadBar araç çubuğuna dönüşür; FileCard × butonu ve `bekliyor` rozeti alır. Backend API'ye dokunulmaz.

**Tech Stack:** Mevcut React + tasarım sistemi token'ları (DESIGN.md — bileşenlerde `dark:` utility YOK).

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-16-baslat-iptal-design.md` — çelişme
- Durum akışı: `bekliyor` → (Başlat) `kuyrukta` → `yükleniyor` → `işleniyor` → `hazır`|`hata`; Durdur: `kuyrukta`→`bekliyor`; `hata` terminaldir (yeniden denenmez)
- Ayarlar (`removeBg`/`seffaf` damgası dahil) **Başlat anında** okunur; upload da Başlat anındaki ayar anlık görüntüsüyle yapılır
- × yalnız `bekliyor` kartlarında; çıkarma `toplam` limit sayacını azaltır; Tümünü temizle yalnız işlem yokken
- Ayar paneli ve Tümünü temizle/Başlat yalnız `islemde` (kuyrukta|yükleniyor|işleniyor var) iken kilitli/gizli; ■ Durdur yalnız `islemde` iken görünür
- Türkçe tam imlâ; ease-out geçişler; token sınıfları (bg-brand, border-default-medium, text-fg-danger, …)
- Her task sonunda commit; doğrulama: `cd frontend && npx vitest run && npm run build`

---

### Task 1: `lib/batch.js` — saf geçiş fonksiyonları (TDD)

**Files:**
- Create: `frontend/src/lib/batch.js`
- Test: `frontend/src/lib/batch.test.js`

**Interfaces:**
- Produces: `baslatGecisi(items, damga = {}) -> items` (yalnız bekliyor → kuyrukta + damga alanları), `durdurGecisi(items) -> items` (yalnız kuyrukta → bekliyor), `gorevCalistirilmali(gorevNesli, guncelNesil) -> boolean`, `bekleyenSayisi(items) -> number`

- [ ] **Step 1: Başarısız testleri yaz**

`frontend/src/lib/batch.test.js`:
```js
import { describe, expect, it } from 'vitest'
import { baslatGecisi, bekleyenSayisi, durdurGecisi, gorevCalistirilmali } from './batch'

const ornek = () => [
  { id: 'a', status: 'bekliyor' },
  { id: 'b', status: 'kuyrukta' },
  { id: 'c', status: 'yükleniyor' },
  { id: 'd', status: 'işleniyor' },
  { id: 'e', status: 'hazır' },
  { id: 'f', status: 'hata' },
]

describe('baslatGecisi', () => {
  it('yalnız bekleyenleri kuyruğa alır ve damgayı uygular', () => {
    const out = baslatGecisi(ornek(), { removeBg: true, seffaf: false })
    expect(out.find((i) => i.id === 'a')).toMatchObject({ status: 'kuyrukta', removeBg: true, seffaf: false })
    expect(out.filter((i) => i.id !== 'a')).toEqual(ornek().filter((i) => i.id !== 'a'))
  })
})

describe('durdurGecisi', () => {
  it('yalnız kuyruktakileri beklemeye döndürür', () => {
    const out = durdurGecisi(ornek())
    expect(out.find((i) => i.id === 'b').status).toBe('bekliyor')
    expect(out.filter((i) => i.id !== 'b')).toEqual(ornek().filter((i) => i.id !== 'b'))
  })
})

describe('gorevCalistirilmali / bekleyenSayisi', () => {
  it('nesil eşleşmesini ve bekleyen sayımını doğru yapar', () => {
    expect(gorevCalistirilmali(3, 3)).toBe(true)
    expect(gorevCalistirilmali(2, 3)).toBe(false)
    expect(bekleyenSayisi(ornek())).toBe(1)
  })
})
```

- [ ] **Step 2: Başarısızlığı doğrula**

Run: `cd frontend && npx vitest run src/lib/batch.test.js`
Expected: FAIL — modül yok

- [ ] **Step 3: Implementasyon**

`frontend/src/lib/batch.js`:
```js
// Parti (batch) durum geçişleri — saf fonksiyonlar.
// Durdurma "nesil" sayacıyla çalışır: Başlat, görevleri o anki nesille kuyruğa atar;
// Durdur nesli artırır; sırası gelen görev nesli eskimişse çalışmadan vazgeçer.

export function baslatGecisi(items, damga = {}) {
  return items.map((it) => (it.status === 'bekliyor' ? { ...it, ...damga, status: 'kuyrukta' } : it))
}

export function durdurGecisi(items) {
  return items.map((it) => (it.status === 'kuyrukta' ? { ...it, status: 'bekliyor' } : it))
}

export function gorevCalistirilmali(gorevNesli, guncelNesil) {
  return gorevNesli === guncelNesil
}

export function bekleyenSayisi(items) {
  return items.filter((it) => it.status === 'bekliyor').length
}
```

- [ ] **Step 4: Geçtiğini doğrula**

Run: `cd frontend && npx vitest run`
Expected: 10 passed (7 mevcut + 3 yeni)

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib/batch.js frontend/src/lib/batch.test.js
git commit -m "feat: parti geçişleri için saf batch fonksiyonları"
```

---

### Task 2: App/FileCard/DownloadBar entegrasyonu

**Files:**
- Modify: `frontend/src/App.jsx`, `frontend/src/components/FileCard.jsx`, `frontend/src/components/DownloadBar.jsx`

**Interfaces:**
- Consumes: Task 1'in dört fonksiyonu; mevcut `uploadFile(file, settings, onProgress)`, `createQueue`
- Produces: `FileCard({ item, onRemove })`; `DownloadBar({ items, islemde, onBaslat, onDurdur, onTemizle })`

- [ ] **Step 1: App.jsx** — aşağıdaki değişiklikleri uygula (dosyanın kalan kısmı — header, SettingsPanel, Dropzone, uyari bloğu — AYNEN kalır):

İmport bloğuna ekle:
```js
import { baslatGecisi, durdurGecisi, gorevCalistirilmali } from './lib/batch'
```

`settingsRef` tanımının altına ekle:
```js
  const itemsRef = useRef(items)
  useEffect(() => { itemsRef.current = items }, [items])
  const nesilRef = useRef(0)
```

`dosyaEkle` fonksiyonunu şu hale getir (artık damga YOK, otomatik kuyruk YOK):
```js
  const dosyaEkle = (dosyalar) => {
    const kalanYer = Math.max(0, MAX_FILES - toplam.current)
    if (dosyalar.length > kalanYer) {
      setUyari(`Tek seferde en fazla ${MAX_FILES} dosya işlenebilir — ${dosyalar.length - kalanYer} dosya alınmadı.`)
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
```

`dosyaEkle`'nin altına üç eylem ekle:
```js
  const baslat = () => {
    const nesil = nesilRef.current
    const ayar = { ...settingsRef.current }
    const damga = {
      removeBg: ayar.removeBg,
      seffaf: ayar.removeBg && ayar.bgMode === 'transparent' && ayar.format !== 'jpeg',
    }
    const secilenler = itemsRef.current.filter((i) => i.status === 'bekliyor')
    if (secilenler.length === 0) return
    setItems((onceki) => baslatGecisi(onceki, damga))
    for (const item of secilenler) {
      queue.current(() => {
        // Durdur'a basıldıysa nesil eskimiştir: upload yapmadan vazgeç (kart bekliyor'a döndü)
        if (!gorevCalistirilmali(nesil, nesilRef.current)) return Promise.resolve(null)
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
    setItems((onceki) => onceki.filter((it) => it.id !== id))
    toplam.current = Math.max(0, toplam.current - 1)
  }

  const tumunuTemizle = () => {
    setItems([])
    toplam.current = 0
    setUyari(null)
  }
```

`mesgul` satırını şu şekilde DEĞİŞTİR ve tüm kullanımlarını güncelle:
```js
  const islemde = items.some(
    (i) => i.status === 'kuyrukta' || i.status === 'yükleniyor' || i.status === 'işleniyor',
  )
```
- `<SettingsPanel ... disabled={islemde} />`
- `{items.map((item) => <FileCard key={item.id} item={item} onRemove={kartCikar} />)}`
- `<DownloadBar items={items} islemde={islemde} onBaslat={baslat} onDurdur={durdur} onTemizle={tumunuTemizle} />`

- [ ] **Step 2: FileCard.jsx** — üç değişiklik:

`ROZET`'e ilk satır olarak ekle:
```js
  bekliyor:   'bg-neutral-secondary-medium text-body-subtle',
```

`etiket` zincirinin sonundaki `: 'Kuyrukta'` kısmını şu hale getir:
```js
          : item.status === 'yükleniyor'
            ? 'Yükleniyor'
            : item.status === 'kuyrukta'
              ? 'Kuyrukta'
              : 'Bekliyor'
```

Bileşen imzasını `FileCard({ item, onRemove })` yap; önizleme kabını `relative` yapıp × butonunu ekle — mevcut:
```jsx
      <div className={`flex aspect-square items-center justify-center overflow-hidden ${item.seffaf && item.status === 'hazır' ? 'seffaf-zemin' : 'bg-neutral-tertiary'}`}>
```
yenisi:
```jsx
      <div className={`relative flex aspect-square items-center justify-center overflow-hidden ${item.seffaf && item.status === 'hazır' ? 'seffaf-zemin' : 'bg-neutral-tertiary'}`}>
        {item.status === 'bekliyor' && onRemove && (
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            aria-label="Listeden çıkar"
            className="pressable absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-default bg-neutral-primary-soft/90 text-body shadow-xs backdrop-blur-sm transition-colors duration-150 ease-out hover:bg-danger-soft hover:text-fg-danger-strong focus:outline-none focus:ring-2 focus:ring-brand-medium"
          >
            <svg className="h-3.5 w-3.5" aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path stroke="currentColor" strokeLinecap="round" strokeWidth="2" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        )}
```
(kapanış `</div>`'i ve içindeki `<img>`/`<span>` aynı kalır.)

- [ ] **Step 3: DownloadBar.jsx** — dosyayı şununla değiştir:

```jsx
import { useState } from 'react'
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
        <div className="bar-in pointer-events-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-base border border-default bg-neutral-primary-soft/95 p-4 shadow-xs backdrop-blur-sm">
          <div className="min-w-40 flex-1">
            <p className="mb-1.5 text-sm text-body" aria-live="polite">
              <span className="font-semibold tabular-nums text-heading">{bekleyen}</span>
              <span> bekliyor · </span>
              <span className="font-semibold tabular-nums text-heading">{hazir.length}</span>
              <span className="tabular-nums"> hazır / {items.length}</span>
              {hatali.length > 0 && (
                <span className="ms-2 rounded bg-danger-soft px-1.5 py-0.5 text-xs font-medium text-fg-danger-strong">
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
                className={`${IKINCIL} text-fg-danger hover:bg-danger-soft hover:text-fg-danger-strong`}
              >
                ■ Durdur
              </button>
            ) : (
              <button type="button" onClick={onBaslat} disabled={bekleyen === 0} className={BIRINCIL}>
                ▶ Başlat ({bekleyen})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Doğrula**

Run: `cd frontend && npx vitest run && npm run build`
Expected: 10 passed; build temiz.

- [ ] **Step 5: Canlı duman testi** (backend 8000 + Vite 5176 çalışıyor)

Tarayıcı yerine curl ile UI doğrulanamaz — build sonrası şu akış elle doğrulanacak (kontrolör/kullanıcı): bırak → kartlar "Bekliyor" → birini ×'le çıkar (sayaç düşer) → ▶ Başlat (N) → kartlar akar → ■ Durdur → kuyruktakiler "Bekliyor"a döner → tekrar Başlat → ZIP. Bu adım implementer için yalnız NOT'tur; implementer vitest+build ile yetinir.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/
git commit -m "feat: bekleyen parti akışı — Başlat, Durdur, tekil çıkarma, Tümünü temizle"
```
