import io
import zipfile

from fastapi.testclient import TestClient
from PIL import Image

from app import storage
from app.main import app

client = TestClient(app)


def _jpeg(w=400, h=200) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (w, h), (150, 50, 50)).save(buf, "JPEG")
    return buf.getvalue()


def _process(data: bytes, **params):
    return client.post(
        "/api/process",
        params={"size": 256, "format": "jpeg", **params},
        files={"file": ("foto.jpg", data, "image/jpeg")},
    )


def test_process_basarili(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    r = _process(_jpeg())
    assert r.status_code == 200
    body = r.json()
    assert len(body["id"]) == 32 and body["size"] == 256 and body["format"] == "jpeg"
    kayit = storage.find(body["id"])
    assert Image.open(kayit).size == (256, 256)


def test_process_bozuk_dosya_415(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    r = _process(b"gorsel degil")
    assert r.status_code == 415
    assert "desteklenmeyen" in r.json()["detail"]


def test_process_buyuk_dosya_413(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    monkeypatch.setattr("app.main.MAX_FILE_BYTES", 100)
    r = _process(_jpeg())
    assert r.status_code == 413


def test_process_gecersiz_parametreler():
    assert _process(_jpeg(), format="bmp").status_code == 422
    assert _process(_jpeg(), size=10).status_code == 422
    assert _process(_jpeg(), quality=0).status_code == 422


def _islenmis_id(monkeypatch, tmp_path) -> str:
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    return _process(_jpeg()).json()["id"]


def test_result_indirme(tmp_path, monkeypatch):
    rid = _islenmis_id(monkeypatch, tmp_path)
    r = client.get(f"/api/result/{rid}")
    assert r.status_code == 200
    assert r.headers["content-type"] == "image/jpeg"
    assert f"kare-{rid[:8]}" in r.headers["content-disposition"]


def test_result_yok_404(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    assert client.get(f"/api/result/{'f' * 32}").status_code == 404
    assert client.get("/api/result/..%2F..%2Fetc").status_code == 404


def test_zip_toplu_indirme(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    ids = [_process(_jpeg()).json()["id"] for _ in range(3)]
    r = client.post("/api/zip", json={"ids": ids + ["f" * 32]})  # olmayan id atlanır
    assert r.status_code == 200
    zf = zipfile.ZipFile(io.BytesIO(r.content))
    assert len(zf.namelist()) == 3


def test_zip_bos_404(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    assert client.post("/api/zip", json={"ids": ["f" * 32]}).status_code == 404


def test_zip_limit_422():
    r = client.post("/api/zip", json={"ids": ["f" * 32] * 101})
    assert r.status_code == 422


from PIL import Image as PILImage

from app import bg_removal


def test_process_remove_bg(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    monkeypatch.setattr(
        bg_removal, "remove_background",
        lambda img, mode="fast": PILImage.new("RGBA", img.size, (0, 0, 0, 0)),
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


def test_process_gecersiz_bg_model_422(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "BASE_DIR", tmp_path)
    r = client.post(
        "/api/process",
        params={"size": 128, "format": "png", "remove_bg": "true", "bg_model": "dev"},
        files={"file": ("foto.jpg", _jpeg(), "image/jpeg")},
    )
    assert r.status_code == 422
    assert "Geçersiz model" in r.json()["detail"]
