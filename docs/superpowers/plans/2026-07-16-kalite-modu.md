# Kalite Modu (fast/quality) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Arka plan silmeye iki kalite modu: fast (isnet-general-use, varsayılan) / quality (birefnet-general) — 8 GB RAM'li makinelerde pratik kullanım.

**Architecture:** `bg_removal.py` model-adına-göre session önbelleği tutar; `process_image` ve API `bg_model` parametresi alır; frontend'e Hızlı/Yüksek kalite radyo grubu eklenir; isnet Docker imajına da gömülür.

**Tech Stack:** Mevcut yığın; ek model: isnet-general-use (~170 MB).

## Global Constraints

- Spec (revize): `docs/superpowers/specs/2026-07-16-arka-plan-silme-design.md` "Kalite modu (revizyon)" bölümü
- `MODELLER = {"fast": "isnet-general-use", "quality": "birefnet-general"}`; varsayılan **fast**
- Geçersiz `bg_model` → 422 "Geçersiz model: fast veya quality olmalı"
- Hızlı testler modeli İNDİRMEZ (mock); gerçek model testleri `@pytest.mark.slow`
- remove_bg kapalıyken davranış değişmez; mevcut testler yeşil kalır
- Türkçe UI, ease-out; her task sonunda commit. Venv: `source backend/.venv/bin/activate`

---

### Task 1: Backend — çok modelli `bg_removal` + `bg_model` API parametresi

**Files:**
- Modify: `backend/app/bg_removal.py`, `backend/app/processing.py`, `backend/app/main.py`
- Test: `backend/tests/test_bg_removal.py`, `backend/tests/test_processing.py`, `backend/tests/test_api.py`

**Interfaces:**
- Produces: `bg_removal.MODELLER: dict[str, str]`, `bg_removal.remove_background(img, mode="fast")`, `bg_removal._get_session(mode)`; `process_image(..., bg_model="fast")` (7. parametre); API `bg_model: str = Query("fast")`

- [ ] **Step 1: Başarısız testleri yaz**

`backend/tests/test_bg_removal.py` dosyasını şununla DEĞİŞTİR (eski 2 test güncelleniyor):
```python
from PIL import Image

from app import bg_removal


def test_session_model_basina_bir_kez(monkeypatch):
    monkeypatch.setattr(bg_removal, "_sessions", {})
    sayac = {"n": 0}

    def sahte_new_session(model):
        sayac["n"] += 1
        return f"session-{model}"

    monkeypatch.setattr("rembg.new_session", sahte_new_session)
    assert bg_removal._get_session("fast") == "session-isnet-general-use"
    assert bg_removal._get_session("fast") == "session-isnet-general-use"
    assert bg_removal._get_session("quality") == "session-birefnet-general"
    assert sayac["n"] == 2


def test_remove_background_rgba_ve_mod(monkeypatch):
    gorulen = {}

    def sahte_get_session(mode):
        gorulen["mode"] = mode
        return "sahte-session"

    monkeypatch.setattr(bg_removal, "_get_session", sahte_get_session)
    monkeypatch.setattr("rembg.remove", lambda img, session: img.convert("RGB"))
    out = bg_removal.remove_background(Image.new("RGB", (10, 10), (5, 5, 5)), mode="quality")
    assert out.mode == "RGBA"
    assert gorulen["mode"] == "quality"
    out2 = bg_removal.remove_background(Image.new("RGB", (10, 10), (5, 5, 5)))
    assert gorulen["mode"] == "fast"
```

`backend/tests/test_processing.py` sonuna ekle:
```python
def test_process_bg_model_gecirilir(monkeypatch):
    gorulen = {}

    def sahte_sil_modlu(img, mode="fast"):
        gorulen["mode"] = mode
        return _sahte_sil(img)

    monkeypatch.setattr(bg_removal, "remove_background", sahte_sil_modlu)
    process_image(_kaynak(), 100, "png", remove_bg=True, bg="white", bg_model="quality")
    assert gorulen["mode"] == "quality"
    process_image(_kaynak(), 100, "png", remove_bg=True, bg="white")
    assert gorulen["mode"] == "fast"
```

`backend/tests/test_api.py` sonuna ekle:
```python
def test_process_gecersiz_bg_model_422(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    r = client.post(
        "/api/process",
        params={"size": 128, "format": "png", "remove_bg": "true", "bg_model": "dev"},
        files={"file": ("foto.jpg", _jpeg(), "image/jpeg")},
    )
    assert r.status_code == 422
    assert "Geçersiz model" in r.json()["detail"]
```

- [ ] **Step 2: Başarısızlığı doğrula**

Run: `cd backend && python -m pytest tests/test_bg_removal.py tests/test_processing.py::test_process_bg_model_gecirilir tests/test_api.py::test_process_gecersiz_bg_model_422 -v`
Expected: FAIL — `AttributeError: _sessions` / `TypeError: unexpected keyword 'mode'` / 200≠422

- [ ] **Step 3: Implementasyon**

`backend/app/bg_removal.py` dosyasını şununla değiştir:
```python
import threading

from PIL import Image

MODELLER = {"fast": "isnet-general-use", "quality": "birefnet-general"}

_lock = threading.Lock()
_sessions: dict[str, object] = {}
_SEMAPHORE = threading.Semaphore(2)


def _get_session(mode: str):
    if mode not in _sessions:
        with _lock:
            if mode not in _sessions:
                from rembg import new_session

                _sessions[mode] = new_session(MODELLER[mode])
    return _sessions[mode]


def remove_background(img: Image.Image, mode: str = "fast") -> Image.Image:
    from rembg import remove

    with _SEMAPHORE:
        return remove(img, session=_get_session(mode)).convert("RGBA")
```

`backend/app/processing.py` — `process_image` imzasına `bg_model: str = "fast"` ekle (bg'den sonra) ve silme çağrısını güncelle:
```python
        img = bg_removal.remove_background(img, mode=bg_model)
```

`backend/app/main.py` — `process` imzasına (`bg`'den sonra) `bg_model: str = Query("fast")` ekle; `BG_RE` kontrolünün hemen altına:
```python
    if bg_model not in bg_removal.MODELLER:
        raise HTTPException(422, "Geçersiz model: fast veya quality olmalı")
```
İmport bloğuna `from . import bg_removal` ekle (storage import satırının yanına). Her iki `run_in_threadpool(process_image, ...)` çağrısına 7. argüman olarak `bg_model` ekle.

- [ ] **Step 4: Geçtiğini doğrula**

Run: `cd backend && python -m pytest tests/ -v`
Expected: 46 passed (44 + processing/api'de 2 yeni; eski 2 bg_removal testi yenileriyle bire bir değişti), 1 deselected

- [ ] **Step 5: Slow test ekle** — `test_processing.py` sonuna:
```python
_ISNET_YOLU = Path(os.environ.get("U2NET_HOME", Path.home() / ".u2net")) / "isnet-general-use.onnx"


@pytest.mark.slow
def test_gercek_isnet_arka_plan_siler():
    if not _ISNET_YOLU.exists():
        pytest.skip("isnet modeli indirilmemiş")
    img = Image.new("RGB", (300, 300), (255, 255, 255))
    for x in range(300):
        for y in range(300):
            if (x - 150) ** 2 + (y - 150) ** 2 < 90 ** 2:
                img.putpixel((x, y), (190, 20, 20))
    buf = io.BytesIO()
    img.save(buf, "PNG")
    out = Image.open(io.BytesIO(process_image(buf.getvalue(), 300, "png", remove_bg=True, bg="transparent", bg_model="fast")))
    assert out.getpixel((150, 150))[3] > 200
    assert out.getpixel((5, 5))[3] < 50
```
Run: `python -m pytest tests/ -q` → 46 passed, 2 deselected.

- [ ] **Step 6: Commit**

```bash
git add backend/
git commit -m "feat: arka plan silmede kalite modu — fast (isnet) / quality (BiRefNet)"
```

---

### Task 2: Frontend — Kalite modu seçici

**Files:**
- Modify: `frontend/src/lib/api.js`, `frontend/src/components/SettingsPanel.jsx`, `frontend/src/App.jsx`
- Test: `frontend/src/lib/api.test.js`

**Interfaces:**
- Consumes: API `bg_model` (Task 1)
- Produces: settings alanı `bgModel: 'fast' | 'quality'` (varsayılan `'fast'`)

- [ ] **Step 1: Başarısız vitest** — `api.test.js`'e ekle:
```js
import { bgModelParam } from './api'

describe('bgModelParam', () => {
  it('silme kapalıyken null, açıkken mod döner (varsayılan fast)', () => {
    expect(bgModelParam({ removeBg: false, bgModel: 'quality' })).toBeNull()
    expect(bgModelParam({ removeBg: true, bgModel: 'quality' })).toBe('quality')
    expect(bgModelParam({ removeBg: true })).toBe('fast')
  })
})
```
Run: `cd frontend && npx vitest run src/lib/api.test.js` → FAIL.

- [ ] **Step 2: api.js** — `bgParam`'ın altına ekle:
```js
export function bgModelParam(settings) {
  if (!settings.removeBg) return null
  return settings.bgModel === 'quality' ? 'quality' : 'fast'
}
```
`uploadFile` içindeki `if (bg) { ... }` bloğuna üçüncü satır ekle:
```js
      q.set('bg_model', bgModelParam(settings))
```

- [ ] **Step 3: App.jsx** — settings başlangıcına `bgModel: 'fast',` ekle (`bgColor` satırından sonra).

- [ ] **Step 4: SettingsPanel.jsx** — silme açıkken görünen bloğun İÇİNE, zemin radio grubu + renk girişi + JPEG notundan SONRA ekle:
```jsx
            <span className="ms-2 text-sm text-gray-700 dark:text-gray-300">Kalite modu:</span>
            {[
              ['fast', 'Hızlı (önerilen)'],
              ['quality', 'Yüksek kalite (yavaş)'],
            ].map(([deger, etiket]) => (
              <label key={deger} className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-900 dark:text-white">
                <input
                  type="radio"
                  name="bgModel"
                  value={deger}
                  checked={(settings.bgModel || 'fast') === deger}
                  disabled={disabled}
                  onChange={() => onChange({ ...settings, bgModel: deger })}
                  className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {etiket}
              </label>
            ))}
```

- [ ] **Step 5: Doğrula + Commit**

Run: `cd frontend && npx vitest run && npm run build` → 7 passed; build temiz.
```bash
git add frontend/src/
git commit -m "feat: kalite modu seçici — Hızlı / Yüksek kalite"
```

---

### Task 3: Docker + yerel doğrulama

**Files:**
- Modify: `Dockerfile`

- [ ] **Step 1: Dockerfile** — mevcut model ön-indirme RUN satırını şununla değiştir:
```dockerfile
# Her iki arka plan silme modelini build'de indir — ilk istek beklemesin
RUN python -c "from rembg import new_session; new_session('isnet-general-use'); new_session('birefnet-general')"
```

- [ ] **Step 2: isnet'i yerel indir + slow testler**

```bash
cd backend && source .venv/bin/activate
python -c "from rembg import new_session; new_session('isnet-general-use')"
python -m pytest tests/ -v -m slow    # 2 passed beklenir (isnet + birefnet; birefnet bellek baskısında dakikalar sürebilir — sabret)
```

- [ ] **Step 3: Canlı hız ölçümü (fast mod)**

Backend 8000'de çalışıyor olmalı. Ölç:
```bash
time curl -s -F "file=@/tmp/bg-test.jpg" "http://localhost:8000/api/process?size=400&format=png&remove_bg=true&bg=white&bg_model=fast"
```
(`/tmp/bg-test.jpg` yoksa: `python -c "from PIL import Image; Image.new('RGB',(400,300),(245,245,245)).save('/tmp/bg-test.jpg')"`.) Expected: ilk istek (session yükleme dahil) < 60 sn; ikinci istek < 15 sn ve `{"id":...}` döner.

- [ ] **Step 4: Docker build doğrulaması + Commit**

```bash
docker compose build 2>&1 | tail -3   # başarılı; isnet katmanı da iner
git add Dockerfile
git commit -m "feat: isnet modeli de Docker imajına gömüldü"
```
(Compose up doğrulaması gerekmiyor — imaj katmanı değişikliği; final canlı test zaten yerelde yapılıyor.)
