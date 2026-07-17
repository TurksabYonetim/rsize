import io
import os
from pathlib import Path

import pillow_heif
import pytest
from PIL import Image

from app import bg_removal
from app.processing import UnsupportedImageError, edge_color, make_square, process_image


def test_edge_color_tek_renk():
    img = Image.new("RGB", (200, 100), (30, 120, 200))
    assert edge_color(img) == (30, 120, 200)


def test_edge_color_kenar_farkli():
    # Kenarları beyaz, ortası kırmızı: kenar rengi kazanmalı
    img = Image.new("RGB", (100, 100), (255, 255, 255))
    for x in range(20, 80):
        for y in range(20, 80):
            img.putpixel((x, y), (255, 0, 0))
    assert edge_color(img) == (255, 255, 255)


def test_edge_color_alpha_beyaza_composite():
    # Tamamen şeffaf kenarlar beyaz sayılmalı (siyah değil)
    img = Image.new("RGBA", (100, 100), (0, 0, 0, 0))
    assert edge_color(img) == (255, 255, 255)


def test_edge_color_kucuk_gorsel():
    # strip, görsel boyutunu aşarsa taşma olmamalı
    img = Image.new("RGB", (4, 4), (10, 20, 30))
    assert edge_color(img) == (10, 20, 30)


def test_make_square_yatay():
    img = Image.new("RGB", (400, 200), (255, 0, 0))
    out = make_square(img, 300, (0, 255, 0))
    assert out.size == (300, 300)
    assert out.getpixel((150, 150)) == (255, 0, 0)   # merkez: fotoğraf
    assert out.getpixel((150, 10)) == (0, 255, 0)    # üst dolgu
    assert out.getpixel((150, 290)) == (0, 255, 0)   # alt dolgu


def test_make_square_dikey():
    img = Image.new("RGB", (200, 400), (255, 0, 0))
    out = make_square(img, 300, (0, 255, 0))
    assert out.getpixel((10, 150)) == (0, 255, 0)    # sol dolgu
    assert out.getpixel((150, 150)) == (255, 0, 0)


def test_make_square_zaten_kare():
    img = Image.new("RGB", (100, 100), (255, 0, 0))
    out = make_square(img, 300, (0, 255, 0))
    assert out.size == (300, 300)
    assert out.getpixel((0, 0)) == (255, 0, 0)       # dolgu yok, tam dolu


def test_make_square_alpha_dolguya_duzlesir():
    img = Image.new("RGBA", (400, 200), (255, 0, 0, 0))  # tamamen şeffaf
    out = make_square(img, 300, (0, 255, 0))
    assert out.mode == "RGB"
    assert out.getpixel((150, 150)) == (0, 255, 0)   # şeffaf alan dolgu rengi oldu


def test_make_square_asiri_oran_cokmez():
    # 2000x3 panorama: sığdırılan yükseklik 0'a yuvarlanmamalı
    img = Image.new("RGB", (2000, 3), (255, 0, 0))
    out = make_square(img, 300, (0, 255, 0))
    assert out.size == (300, 300)


def test_make_square_seffaf_tuvalde_alpha_korunur():
    # Yarı şeffaf piksel (alpha=128) şeffaf tuvale aynen taşınmalı — karelenmemeli (~64 hatası)
    img = Image.new("RGBA", (100, 100), (200, 40, 40, 128))
    out = make_square(img, 100, None)
    r, g, b, a = out.getpixel((50, 50))
    assert a == 128, f"alpha korunmalıydı, geldi: {a}"
    assert r == 200, f"RGB premultiply edilmemeliydi, geldi: {r}"


def _bytes_of(img: Image.Image, fmt: str, **kw) -> bytes:
    buf = io.BytesIO()
    img.save(buf, fmt, **kw)
    return buf.getvalue()


def test_process_jpeg_kare_cikti():
    data = _bytes_of(Image.new("RGB", (400, 200), (200, 10, 10)), "JPEG")
    out = Image.open(io.BytesIO(process_image(data, 512, "jpeg")))
    assert out.format == "JPEG"
    assert out.size == (512, 512)


def test_process_png_ve_webp():
    data = _bytes_of(Image.new("RGB", (100, 300), (5, 5, 5)), "PNG")
    assert Image.open(io.BytesIO(process_image(data, 256, "png"))).format == "PNG"
    assert Image.open(io.BytesIO(process_image(data, 256, "webp"))).format == "WEBP"


def test_process_heic_girdisi():
    heif = pillow_heif.from_pillow(Image.new("RGB", (300, 200), (10, 200, 10)))
    buf = io.BytesIO()
    heif.save(buf)
    out = Image.open(io.BytesIO(process_image(buf.getvalue(), 256, "jpeg")))
    assert out.size == (256, 256)


def test_process_exif_yon_duzeltmesi():
    # Üst şeridi mavi, kalanı kırmızı 400x200 görsel; Orientation=6 → döndürülünce
    # mavi şerit fotoğrafın SAĞ kenarına gelir. Döndürme atlanırsa iki assert de patlar.
    img = Image.new("RGB", (400, 200), (200, 0, 0))
    for x in range(400):
        for y in range(20):
            img.putpixel((x, y), (0, 0, 200))
    exif = Image.Exif()
    exif[274] = 6
    data = _bytes_of(img, "JPEG", exif=exif)
    out = Image.open(io.BytesIO(process_image(data, 400, "png")))
    assert out.size == (400, 400)
    r, g, b = out.getpixel((295, 200))
    assert b > 150 and r < 100, "mavi şerit sağ kenarda olmalıydı (EXIF döndürme uygulanmamış)"
    r, g, b = out.getpixel((200, 108))
    assert r > 150 and b < 100, "üst bölge kırmızı olmalıydı (EXIF döndürme uygulanmamış)"


def test_process_bozuk_dosya():
    with pytest.raises(UnsupportedImageError):
        process_image(b"bu bir gorsel degil", 256, "jpeg")


def test_process_animasyonlu_gif_ilk_kare():
    k1 = Image.new("RGB", (100, 50), (255, 0, 0))
    k2 = Image.new("RGB", (100, 50), (0, 0, 255))
    buf = io.BytesIO()
    k1.save(buf, "GIF", save_all=True, append_images=[k2])
    out = Image.open(io.BytesIO(process_image(buf.getvalue(), 128, "jpeg")))
    assert out.size == (128, 128)


def test_process_seffaf_gif_dolgusu_beyaz():
    # Şeffaf paletli GIF: şeffaf alan beyaz sayılmalı, palet rengine düşmemeli
    img = Image.new("RGBA", (100, 50), (0, 0, 0, 0))
    img.putpixel((50, 25), (255, 0, 0, 255))
    pal = img.convert("P", palette=Image.ADAPTIVE)
    buf = io.BytesIO()
    pal.save(buf, "GIF", transparency=0)
    out = Image.open(io.BytesIO(process_image(buf.getvalue(), 100, "png")))
    r, g, b = out.getpixel((5, 50))[:3]
    assert r > 200 and g > 200 and b > 200, f"dolgu beyaz olmalıydı, geldi: {(r, g, b)}"


def test_process_p_mode_rgbye_normalize_edilir():
    # P-mode girdi işlenirken RGB'ye çevrilmeli (LANCZOS sessizce NEAREST'a düşmesin)
    img = Image.new("RGB", (400, 200), (30, 120, 200)).convert("P", palette=Image.ADAPTIVE)
    buf = io.BytesIO()
    img.save(buf, "PNG")
    out = Image.open(io.BytesIO(process_image(buf.getvalue(), 256, "png")))
    assert out.size == (256, 256)


def test_process_avif_girdisi():
    import pillow_heif as _heif

    # 0.21'de AVIF codec varlığı `have_avif` ile değil, libheif_info() encoder
    # listesiyle tespit ediliyor.
    if not _heif.libheif_info().get("encoders", {}).get("aom"):
        pytest.skip("pillow-heif AVIF (aom) codec'i yok")
    heif = _heif.from_pillow(Image.new("RGB", (300, 200), (10, 200, 10)))
    buf = io.BytesIO()
    heif.save(buf, format="AVIF")
    out = Image.open(io.BytesIO(process_image(buf.getvalue(), 256, "jpeg")))
    assert out.size == (256, 256)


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
    monkeypatch.setattr(bg_removal, "remove_background", lambda img, mode="fast": _sahte_sil(img))
    out = Image.open(io.BytesIO(process_image(_kaynak(), 200, "jpeg", remove_bg=True, bg="white")))
    r, g, b = out.getpixel((4, 4))[:3]
    assert r > 240 and g > 240 and b > 240          # köşe beyaz
    assert out.getpixel((100, 100))[0] > 150         # merkez kırmızı


def test_remove_bg_ozel_renk(monkeypatch):
    monkeypatch.setattr(bg_removal, "remove_background", lambda img, mode="fast": _sahte_sil(img))
    out = Image.open(io.BytesIO(process_image(_kaynak(), 200, "png", remove_bg=True, bg="#00ff00")))
    r, g, b = out.getpixel((4, 4))[:3]
    assert g > 240 and r < 20 and b < 20             # köşe yeşil


def test_remove_bg_seffaf_png(monkeypatch):
    monkeypatch.setattr(bg_removal, "remove_background", lambda img, mode="fast": _sahte_sil(img))
    out = Image.open(io.BytesIO(process_image(_kaynak(), 200, "png", remove_bg=True, bg="transparent")))
    assert out.mode == "RGBA"
    assert out.getpixel((4, 4))[3] == 0              # köşe şeffaf
    assert out.getpixel((100, 100))[3] == 255        # merkez opak


def test_remove_bg_seffaf_webp(monkeypatch):
    monkeypatch.setattr(bg_removal, "remove_background", lambda img, mode="fast": _sahte_sil(img))
    out = Image.open(io.BytesIO(process_image(_kaynak(), 200, "webp", remove_bg=True, bg="transparent")))
    assert out.mode == "RGBA"
    assert out.getpixel((4, 4))[3] == 0


def test_remove_bg_seffaf_jpeg_beyaza_duser(monkeypatch):
    monkeypatch.setattr(bg_removal, "remove_background", lambda img, mode="fast": _sahte_sil(img))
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
