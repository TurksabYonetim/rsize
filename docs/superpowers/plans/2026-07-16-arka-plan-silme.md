# Arka Plan Silme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rsize'a isteğe bağlı, BiRefNet kalitesinde arka plan silme adımı eklemek; silinen arka planın yerine beyaz/renk/şeffaf zemin.

**Architecture:** `rembg` (BiRefNet-general, CPU) yeni `app/bg_removal.py` modülünde lazy-yüklenen tek session + `Semaphore(2)` ile çalışır. `process_image` `remove_bg`/`bg` parametreleri alır; silme açıkken kenar-rengi dolgusu yerine seçilen zemin kullanılır, `make_square` şeffaf tuvali destekler. Frontend'e toggle + zemin seçici eklenir. Model Docker imajına build'de gömülür.

**Tech Stack:** rembg 2.0.x + onnxruntime (CPU), mevcut FastAPI/Pillow/React yığını.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-16-arka-plan-silme-design.md` — çelişme. Mevcut davranış `remove_bg=False` iken **bit düzeyinde değişmez**.
- Model sabit: `birefnet-general`; rembg yalnız `app/bg_removal.py` içinde import edilir (fonksiyon içi lazy import).
- Eşzamanlı silme sınırı: `threading.Semaphore(2)`.
- `bg` doğrulaması: `^(white|transparent|#[0-9a-fA-F]{6})$`; geçersizse `422` + "Geçersiz arka plan: white, transparent veya #RRGGBB olmalı".
- `transparent` yalnız png/webp'de; fmt=jpeg iken sessizce beyaza düşer.
- Gerçek model testleri `@pytest.mark.slow`; varsayılan koşu `-m "not slow"` (backend/pytest.ini). Hızlı testler rembg'yi monkeypatch'ler, model indirmez.
- Tüm UI metinleri/hata mesajları Türkçe; geçişler ease-out.
- Her task sonunda commit. Backend venv: `source backend/.venv/bin/activate`.

---

### Task 1: `bg_removal.py` — lazy session + semaphore

**Files:**
- Create: `backend/app/bg_removal.py`
- Modify: `backend/requirements.txt`
- Test: `backend/tests/test_bg_removal.py`

**Interfaces:**
- Produces: `bg_removal.remove_background(img: Image.Image) -> Image.Image` (her zaman RGBA), `bg_removal.MODEL_NAME = "birefnet-general"`, `bg_removal._get_session()`, `bg_removal._SEMAPHORE`

- [ ] **Step 1: Bağımlılık ekle**

`backend/requirements.txt` sonuna ekle:
```
rembg==2.0.*
onnxruntime==1.*
```

Kur: `cd backend && source .venv/bin/activate && pip install -r requirements.txt` — hatasız bitmeli (model İNMEZ; sadece paket kurulur).

- [ ] **Step 2: Başarısız testleri yaz**

`backend/tests/test_bg_removal.py`:
```python
from PIL import Image

from app import bg_removal


def test_session_bir_kez_olusur(monkeypatch):
    monkeypatch.setattr(bg_removal, "_session", None)
    sayac = {"n": 0}

    def sahte_new_session(model):
        sayac["n"] += 1
        return f"session-{model}"

    monkeypatch.setattr("rembg.new_session", sahte_new_session)
    assert bg_removal._get_session() == "session-birefnet-general"
    assert bg_removal._get_session() == "session-birefnet-general"
    assert sayac["n"] == 1


def test_remove_background_rgba_doner(monkeypatch):
    monkeypatch.setattr(bg_removal, "_get_session", lambda: "sahte-session")
    monkeypatch.setattr("rembg.remove", lambda img, session: img.convert("RGB"))
    out = bg_removal.remove_background(Image.new("RGB", (10, 10), (5, 5, 5)))
    assert out.mode == "RGBA"
```

- [ ] **Step 3: Başarısızlığı doğrula**

Run: `cd backend && python -m pytest tests/test_bg_removal.py -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.bg_removal'`

- [ ] **Step 4: Implementasyon**

`backend/app/bg_removal.py`:
```python
import threading

from PIL import Image

MODEL_NAME = "birefnet-general"

_lock = threading.Lock()
_session = None
_SEMAPHORE = threading.Semaphore(2)


def _get_session():
    global _session
    if _session is None:
        with _lock:
            if _session is None:
                from rembg import new_session

                _session = new_session(MODEL_NAME)
    return _session


def remove_background(img: Image.Image) -> Image.Image:
    from rembg import remove

    with _SEMAPHORE:
        return remove(img, session=_get_session()).convert("RGBA")
```

- [ ] **Step 5: Geçtiğini doğrula**

Run: `cd backend && python -m pytest tests/test_bg_removal.py -v`
Expected: PASS (2 passed)

- [ ] **Step 6: Commit**

```bash
git add backend/requirements.txt backend/app/bg_removal.py backend/tests/test_bg_removal.py
git commit -m "feat: rembg tabanlı arka plan silme modülü (lazy session + semaphore)"
```

---

### Task 2: `process_image` genişletmesi — zemin çözümleme + şeffaf tuval

**Files:**
- Modify: `backend/app/processing.py`
- Create: `backend/pytest.ini`
- Test: `backend/tests/test_processing.py`

**Interfaces:**
- Consumes: `bg_removal.remove_background` (Task 1)
- Produces: `process_image(data, size, fmt, quality=90, remove_bg=False, bg="white") -> bytes`; `make_square(img, size, fill)` artık `fill=None` kabul eder (şeffaf RGBA tuval); `_resolve_fill(bg: str, fmt: str) -> tuple | None`

- [ ] **Step 1: pytest.ini oluştur** (slow marker + varsayılan dışlama)

`backend/pytest.ini`:
```ini
[pytest]
markers =
    slow: gerçek BiRefNet modeli gerektiren yavaş testler
addopts = -m "not slow"
```

Run: `cd backend && python -m pytest tests/ -q` → mevcut 34 test yine geçmeli (32 + Task 1'in 2'si).

- [ ] **Step 2: Başarısız testleri yaz** — `backend/tests/test_processing.py` sonuna ekle:

```python
import os
from pathlib import Path

from app import bg_removal


def _sahte_sil(img):
    # Deterministik sahte silme: orta bölge opak kırmızı, kalanı şeffaf
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    w, h = img.size
    for x in range(w // 4, 3 * w // 4):
        for y in range(h // 4, 3 * h // 4):
            out.putpixel((x, y), (200, 30, 30, 255))
    return out


def _kaynak() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (200, 100), (10, 90, 160)).save(buf, "PNG")
    return buf.getvalue()


def test_remove_bg_beyaz_zemin_jpeg(monkeypatch):
    monkeypatch.setattr(bg_removal, "remove_background", _sahte_sil)
    out = Image.open(io.BytesIO(process_image(_kaynak(), 200, "jpeg", remove_bg=True, bg="white")))
    r, g, b = out.getpixel((4, 4))[:3]
    assert r > 240 and g > 240 and b > 240          # köşe beyaz
    assert out.getpixel((100, 100))[0] > 150         # merkez kırmızı


def test_remove_bg_ozel_renk(monkeypatch):
    monkeypatch.setattr(bg_removal, "remove_background", _sahte_sil)
    out = Image.open(io.BytesIO(process_image(_kaynak(), 200, "png", remove_bg=True, bg="#00ff00")))
    r, g, b = out.getpixel((4, 4))[:3]
    assert g > 240 and r < 20 and b < 20             # köşe yeşil


def test_remove_bg_seffaf_png(monkeypatch):
    monkeypatch.setattr(bg_removal, "remove_background", _sahte_sil)
    out = Image.open(io.BytesIO(process_image(_kaynak(), 200, "png", remove_bg=True, bg="transparent")))
    assert out.mode == "RGBA"
    assert out.getpixel((4, 4))[3] == 0              # köşe şeffaf
    assert out.getpixel((100, 100))[3] == 255        # merkez opak


def test_remove_bg_seffaf_jpeg_beyaza_duser(monkeypatch):
    monkeypatch.setattr(bg_removal, "remove_background", _sahte_sil)
    out = Image.open(io.BytesIO(process_image(_kaynak(), 200, "jpeg", remove_bg=True, bg="transparent")))
    assert out.format == "JPEG"
    r, g, b = out.getpixel((4, 4))[:3]
    assert r > 240 and g > 240 and b > 240


def test_remove_bg_kapaliyken_bg_yok_sayilir(monkeypatch):
    # remove_bg=False iken bg parametresi etkisiz, kenar rengi çalışır
    cagrildi = {"n": 0}

    def sayan_sil(img):
        cagrildi["n"] += 1
        return img

    monkeypatch.setattr(bg_removal, "remove_background", sayan_sil)
    data = _bytes_of(Image.new("RGB", (400, 200), (30, 120, 200)), "PNG")
    out = Image.open(io.BytesIO(process_image(data, 300, "png", remove_bg=False, bg="#ff0000")))
    assert cagrildi["n"] == 0
    r, g, b = out.getpixel((150, 10))[:3]
    assert (r, g, b) == (30, 120, 200)               # dolgu hâlâ kenar rengi


_MODEL_YOLU = Path(os.environ.get("U2NET_HOME", Path.home() / ".u2net")) / "birefnet-general.onnx"


@pytest.mark.slow
def test_gercek_model_arka_plan_siler():
    if not _MODEL_YOLU.exists():
        pytest.skip("BiRefNet modeli indirilmemiş")
    img = Image.new("RGB", (300, 300), (255, 255, 255))
    for x in range(300):
        for y in range(300):
            if (x - 150) ** 2 + (y - 150) ** 2 < 90 ** 2:
                img.putpixel((x, y), (190, 20, 20))
    buf = io.BytesIO()
    img.save(buf, "PNG")
    out = Image.open(io.BytesIO(process_image(buf.getvalue(), 300, "png", remove_bg=True, bg="transparent")))
    assert out.getpixel((150, 150))[3] > 200         # daire merkezi opak
    assert out.getpixel((5, 5))[3] < 50              # köşe şeffaf(a yakın)
```

- [ ] **Step 3: Başarısızlığı doğrula**

Run: `cd backend && python -m pytest tests/test_processing.py -v`
Expected: yeni testler FAIL — `TypeError: process_image() got an unexpected keyword argument 'remove_bg'`

- [ ] **Step 4: Implementasyon** — `backend/app/processing.py`:

İmport bloğuna ekle (`register_heif_opener()` satırından sonra):
```python
from . import bg_removal
```

`make_square`'ın ilk satırını değiştir — mevcut:
```python
    canvas = Image.new("RGB", (size, size), fill)
```
yenisi:
```python
    if fill is None:
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    else:
        canvas = Image.new("RGB", (size, size), fill)
```
(İmza `fill: tuple[int, int, int] | None` olarak güncellenir; geri kalan gövde aynı.)

`SAVE_FORMAT` satırından sonra ekle:
```python
def _resolve_fill(bg: str, fmt: str) -> tuple[int, int, int] | None:
    if bg == "transparent":
        return None if fmt in ("png", "webp") else (255, 255, 255)
    if bg == "white":
        return (255, 255, 255)
    return tuple(int(bg[i : i + 2], 16) for i in (1, 3, 5))
```

`process_image`'ı şu hale getir:
```python
def process_image(
    data: bytes,
    size: int,
    fmt: str,
    quality: int = 90,
    remove_bg: bool = False,
    bg: str = "white",
) -> bytes:
    try:
        img = Image.open(io.BytesIO(data))
        img.load()
    except Exception as exc:
        raise UnsupportedImageError(str(exc)) from exc
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGBA" if ("A" in img.getbands() or "transparency" in img.info) else "RGB")
    if remove_bg:
        img = bg_removal.remove_background(img)
        fill = _resolve_fill(bg, fmt)
    else:
        fill = edge_color(img)
    square = make_square(img, size, fill)
    buf = io.BytesIO()
    square.save(buf, SAVE_FORMAT[fmt], quality=quality)
    return buf.getvalue()
```

- [ ] **Step 5: Geçtiğini doğrula**

Run: `cd backend && python -m pytest tests/ -v`
Expected: 39 passed (34 + yeni 5; slow test deselect edilir). Regresyon yok.

- [ ] **Step 6: Commit**

```bash
git add backend/app/processing.py backend/pytest.ini backend/tests/test_processing.py
git commit -m "feat: process_image arka plan silme ve zemin seçimi destekliyor"
```

---

### Task 3: API — `remove_bg` ve `bg` parametreleri

**Files:**
- Modify: `backend/app/main.py`
- Test: `backend/tests/test_api.py`

**Interfaces:**
- Consumes: `process_image(..., remove_bg, bg)` (Task 2)
- Produces: `POST /api/process?remove_bg=&bg=` — geçersiz bg → 422 Türkçe; yanıt gövdesi değişmez

- [ ] **Step 1: Başarısız testleri yaz** — `backend/tests/test_api.py` sonuna ekle:

```python
from PIL import Image as PILImage

from app import bg_removal


def test_process_remove_bg(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    monkeypatch.setattr(
        bg_removal, "remove_background",
        lambda img: PILImage.new("RGBA", img.size, (0, 0, 0, 0)),
    )
    r = client.post(
        "/api/process",
        params={"size": 128, "format": "png", "remove_bg": "true", "bg": "#00ff00"},
        files={"file": ("foto.jpg", _jpeg(), "image/jpeg")},
    )
    assert r.status_code == 200
    kayit = PILImage.open(storage.find(r.json()["id"]))
    assert kayit.getpixel((64, 64))[:3] == (0, 255, 0)   # tamamen silinen görsel → düz zemin


def test_process_gecersiz_bg_422(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    r = client.post(
        "/api/process",
        params={"size": 128, "format": "png", "remove_bg": "true", "bg": "kirmizi"},
        files={"file": ("foto.jpg", _jpeg(), "image/jpeg")},
    )
    assert r.status_code == 422
    assert "Geçersiz arka plan" in r.json()["detail"]


def test_process_varsayilan_remove_bg_kapali(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)

    def patlat(img):
        raise AssertionError("remove_bg kapalıyken çağrılmamalı")

    monkeypatch.setattr(bg_removal, "remove_background", patlat)
    assert _process(_jpeg()).status_code == 200
```

- [ ] **Step 2: Başarısızlığı doğrula**

Run: `cd backend && python -m pytest tests/test_api.py -v`
Expected: `test_process_gecersiz_bg_422` FAIL (200 döner — parametre henüz yok); diğer yeni testlerden en az biri FAIL.

- [ ] **Step 3: Implementasyon** — `backend/app/main.py`:

İmport bloğuna `import re` ekle. `MAX_FILE_BYTES` satırının üstüne:
```python
BG_RE = re.compile(r"^(white|transparent|#[0-9a-fA-F]{6})$")
```

`process` imzasına iki parametre ekle (quality'den sonra):
```python
    remove_bg: bool = Query(False),
    bg: str = Query("white"),
```

Gövdenin başına (file.size kontrolünden ÖNCE):
```python
    if not BG_RE.fullmatch(bg):
        raise HTTPException(422, "Geçersiz arka plan: white, transparent veya #RRGGBB olmalı")
```

`run_in_threadpool` çağrısını güncelle:
```python
        cikti = await run_in_threadpool(process_image, data, size, format, quality, remove_bg, bg)
```

- [ ] **Step 4: Geçtiğini doğrula**

Run: `cd backend && python -m pytest tests/ -v`
Expected: 42 passed (slow hariç).

- [ ] **Step 5: Commit**

```bash
git add backend/app/main.py backend/tests/test_api.py
git commit -m "feat: /api/process remove_bg ve bg parametreleri"
```

---

### Task 4: Frontend — toggle, zemin seçici, kart ibareleri

**Files:**
- Modify: `frontend/src/lib/api.js`, `frontend/src/components/SettingsPanel.jsx`, `frontend/src/components/FileCard.jsx`, `frontend/src/App.jsx`, `frontend/src/index.css`
- Test: `frontend/src/lib/api.test.js`

**Interfaces:**
- Consumes: Task 3'ün API parametreleri
- Produces: `bgParam(settings) -> string | null` (api.js'ten export); settings şekli `{ size, format, quality, removeBg: bool, bgMode: 'white'|'color'|'transparent', bgColor: '#RRGGBB' }`; item alanları `removeBg: bool`, `seffaf: bool`

- [ ] **Step 1: Başarısız vitest yaz**

`frontend/src/lib/api.test.js`:
```js
import { describe, expect, it } from 'vitest'
import { bgParam } from './api'

describe('bgParam', () => {
  it('silme kapalıyken null döner', () => {
    expect(bgParam({ removeBg: false, bgMode: 'color', bgColor: '#ff0000' })).toBeNull()
  })
  it('beyaz ve şeffaf modları adıyla döner', () => {
    expect(bgParam({ removeBg: true, bgMode: 'white' })).toBe('white')
    expect(bgParam({ removeBg: true, bgMode: 'transparent' })).toBe('transparent')
  })
  it('renk modunda seçilen hex döner', () => {
    expect(bgParam({ removeBg: true, bgMode: 'color', bgColor: '#00ff00' })).toBe('#00ff00')
  })
})
```

Run: `cd frontend && npx vitest run src/lib/api.test.js` → FAIL (bgParam export yok).

- [ ] **Step 2: api.js güncelle**

`frontend/src/lib/api.js` başına ekle:
```js
export function bgParam(settings) {
  if (!settings.removeBg) return null
  return settings.bgMode === 'color' ? settings.bgColor : settings.bgMode
}
```

`uploadFile` içinde `const q = new URLSearchParams({...})` bloğundan sonra ekle:
```js
    const bg = bgParam(settings)
    if (bg) {
      q.set('remove_bg', 'true')
      q.set('bg', bg)
    }
```

Run: `npx vitest run` → 6 passed (3 queue + 3 yeni).

- [ ] **Step 3: SettingsPanel'e toggle + zemin seçici**

`frontend/src/components/SettingsPanel.jsx` — dış sarmalayıcıyı değiştir: mevcut `return (<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">...</div>)` yapısını şuna çevir (mevcut üç alan — boyut/format/kalite — grid içinde AYNEN kalır):

```jsx
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* ...mevcut boyut, format, kalite alanları değişmeden... */}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <label className="inline-flex cursor-pointer items-center">
          <input
            type="checkbox"
            checked={settings.removeBg}
            disabled={disabled}
            onChange={(e) => onChange({ ...settings, removeBg: e.target.checked })}
            className="peer sr-only"
          />
          <div className="peer relative h-6 w-11 rounded-full bg-gray-200 transition-colors duration-200 ease-out after:absolute after:start-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full dark:border-gray-600 dark:bg-gray-700" />
          <span className="ms-3 text-sm font-medium text-gray-900 dark:text-white">Arka planı sil</span>
        </label>
        {settings.removeBg && (
          <div className="card-in flex flex-wrap items-center gap-4">
            <span className="text-sm text-gray-700 dark:text-gray-300">Yeni arka plan:</span>
            {[
              ['white', 'Beyaz'],
              ['color', 'Renk'],
              ['transparent', 'Şeffaf'],
            ].map(([deger, etiket]) => (
              <label key={deger} className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-900 dark:text-white">
                <input
                  type="radio"
                  name="bgMode"
                  value={deger}
                  checked={settings.bgMode === deger}
                  disabled={disabled}
                  onChange={() => onChange({ ...settings, bgMode: deger })}
                  className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {etiket}
              </label>
            ))}
            {settings.bgMode === 'color' && (
              <input
                type="color"
                value={settings.bgColor}
                disabled={disabled}
                onChange={(e) => onChange({ ...settings, bgColor: e.target.value })}
                aria-label="Arka plan rengi"
                className="h-8 w-12 cursor-pointer rounded border border-gray-300 dark:border-gray-600"
              />
            )}
            {settings.bgMode === 'transparent' && settings.format === 'jpeg' && (
              <span className="text-xs text-yellow-700 dark:text-yellow-400">
                JPEG şeffaflık desteklemez — beyaz kullanılacak
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
```

- [ ] **Step 4: App.jsx güncelle**

Settings başlangıç durumunu değiştir:
```js
  const [settings, setSettings] = useState({
    size: 1080,
    format: 'jpeg',
    quality: 90,
    removeBg: false,
    bgMode: 'white',
    bgColor: '#F5F5F5',
  })
```

`dosyaEkle` içindeki `yeniler` map'inde item nesnesine iki alan ekle (`error` alanından sonra):
```js
        removeBg: settingsRef.current.removeBg,
        seffaf:
          settingsRef.current.removeBg &&
          settingsRef.current.bgMode === 'transparent' &&
          settingsRef.current.format !== 'jpeg',
```

- [ ] **Step 5: FileCard güncelle**

`frontend/src/components/FileCard.jsx` — durum etiketi satırını değiştir; mevcut:
```jsx
            {item.status === 'hazır' ? 'hazır ✓' : item.status === 'hata' ? 'hata ✗' : item.status}
```
yenisi:
```jsx
            {item.status === 'hazır'
              ? 'hazır ✓'
              : item.status === 'hata'
                ? 'hata ✗'
                : item.status === 'işleniyor' && item.removeBg
                  ? 'arka plan siliniyor…'
                  : item.status}
```

Önizleme kabını şeffaf sonuçlarda satranç desenine al; mevcut:
```jsx
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-t-lg bg-gray-100 dark:bg-gray-700">
```
yenisi:
```jsx
      <div className={`flex aspect-square items-center justify-center overflow-hidden rounded-t-lg ${item.seffaf && item.status === 'hazır' ? 'seffaf-zemin' : 'bg-gray-100 dark:bg-gray-700'}`}>
```

- [ ] **Step 6: index.css'e satranç deseni**

`frontend/src/index.css` sonuna ekle:
```css
/* Şeffaf sonuç önizlemesi için satranç deseni */
.seffaf-zemin {
  background-color: #ffffff;
  background-image:
    linear-gradient(45deg, #d4d4d4 25%, transparent 25%, transparent 75%, #d4d4d4 75%),
    linear-gradient(45deg, #d4d4d4 25%, transparent 25%, transparent 75%, #d4d4d4 75%);
  background-size: 16px 16px;
  background-position: 0 0, 8px 8px;
}
```

- [ ] **Step 7: Doğrula**

Run: `cd frontend && npx vitest run && npm run build`
Expected: 6 passed; build temiz.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/
git commit -m "feat: arka plan silme arayüzü — toggle, zemin seçici, kart ibareleri"
```

---

### Task 5: Docker — modeli imaja göm

**Files:**
- Modify: `Dockerfile`

**Interfaces:**
- Consumes: Task 1'in rembg bağımlılığı
- Produces: build sırasında `birefnet-general` modeli indirilmiş imaj; ilk istekte indirme yok

- [ ] **Step 1: Dockerfile'a ön-indirme katmanı**

`Dockerfile`'da `RUN pip install --no-cache-dir -r requirements.txt` satırından SONRA, `COPY backend/app ./app` satırından ÖNCE ekle:
```dockerfile
# BiRefNet modelini build'de indir — ilk istek beklemesin
RUN python -c "from rembg import new_session; new_session('birefnet-general')"
```

- [ ] **Step 2: Doğrula** (model indirme nedeniyle build birkaç dakika sürer)

```bash
docker compose build 2>&1 | tail -5
docker compose up -d
sleep 5
curl -s http://localhost:8000/health          # {"status":"ok"}
docker compose down
```
(Yerel 8000 portu dev uvicorn'la çakışıyorsa önce onu durdur ya da compose'u geçici farklı porta alma — doğrulama sonrası eski hale getir.)

- [ ] **Step 3: Commit**

```bash
git add Dockerfile
git commit -m "feat: BiRefNet modeli Docker imajına gömüldü"
```

---

### Task 6: Uçtan uca doğrulama + dokümantasyon senkronu

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: CLAUDE.md kapsam listesi güncelle**

`CLAUDE.md`'deki "Kapsam dışı (ekleme!)" bölümünden **"arka plan silme"** ibaresini çıkar (artık kapsam içi); satırı şu hale getir:
```
Kullanıcı hesabı, veritabanı, kalıcı arşiv, crop modu — tasarım gereği kapsam dışıdır; kullanıcı istemeden ekleme.
```
Ayrıca "Mimari" bölümündeki backend satırına `rembg (BiRefNet)` ekle:
```
- `backend/` — Python 3.12 + FastAPI + Pillow (+pillow-heif, +rembg/BiRefNet arka plan silme)
```

- [ ] **Step 2: Modeli yerel geliştirme için indir** (~500 MB, bir kez)

```bash
cd backend && source .venv/bin/activate
python -c "from rembg import new_session; new_session('birefnet-general')"
```

- [ ] **Step 3: Tam test — slow dahil**

```bash
cd backend && python -m pytest tests/ -v -m "not slow" && python -m pytest tests/ -v -m slow
cd ../frontend && npx vitest run && npm run build
```
Expected: hızlı takım 42 passed; slow takım 1 passed (model indirildiği için skip olmaz); vitest 6; build temiz.

- [ ] **Step 4: Canlı akış (gerçek model)**

```bash
cd backend && source .venv/bin/activate
python - <<'EOF'
from PIL import Image
img = Image.new("RGB", (400, 300), (240, 240, 240))
for x in range(120, 280):
    for y in range(70, 230):
        img.putpixel((x, y), (180, 30, 30))
img.save("/tmp/bg-test.jpg", quality=92)
EOF
uvicorn app.main:app --port 8003 &
sleep 2
ID=$(curl -s -F "file=@/tmp/bg-test.jpg" "http://localhost:8003/api/process?size=400&format=png&remove_bg=true&bg=transparent" | python -c "import sys,json;print(json.load(sys.stdin)['id'])")
curl -s "http://localhost:8003/api/result/$ID" -o /tmp/bg-sonuc.png
python -c "
from PIL import Image
im = Image.open('/tmp/bg-sonuc.png')
print('mod:', im.mode, 'boyut:', im.size)
print('köşe alpha:', im.getpixel((5, 5))[3], '(0 olmalı ~şeffaf)')
print('merkez alpha:', im.getpixel((200, 200))[3], '(255 olmalı ~opak)')
"
kill %1
```
Expected: `köşe alpha: 0` civarı, `merkez alpha: 255` civarı.

- [ ] **Step 5: Commit ve durum**

```bash
git add CLAUDE.md
git commit -m "docs: arka plan silme kapsama alındı, CLAUDE.md güncellendi"
git status --short   # temiz olmalı
```
