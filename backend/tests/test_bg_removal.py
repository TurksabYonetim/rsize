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
