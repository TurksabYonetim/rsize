import io

import numpy as np
from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()

from . import bg_removal


class UnsupportedImageError(Exception):
    """Açılamayan veya desteklenmeyen görsel."""


def edge_color(img: Image.Image, strip: int = 8) -> tuple[int, int, int]:
    if "A" in img.getbands():
        beyaz = Image.new("RGBA", img.size, (255, 255, 255, 255))
        img = Image.alpha_composite(beyaz, img.convert("RGBA"))
    rgb = np.asarray(img.convert("RGB"))
    h, w = rgb.shape[:2]
    s = max(1, min(strip, h // 2, w // 2))
    kenarlar = np.concatenate([
        rgb[:s].reshape(-1, 3),
        rgb[-s:].reshape(-1, 3),
        rgb[:, :s].reshape(-1, 3),
        rgb[:, -s:].reshape(-1, 3),
    ])
    return tuple(int(v) for v in np.median(kenarlar, axis=0))


def make_square(img: Image.Image, size: int, fill: tuple[int, int, int] | None = None) -> Image.Image:
    if fill is None:
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    else:
        canvas = Image.new("RGB", (size, size), fill)
    oran = min(size / img.width, size / img.height)
    hedef = (max(1, round(img.width * oran)), max(1, round(img.height * oran)))
    fitted = img.resize(hedef, Image.LANCZOS)
    pos = ((size - fitted.width) // 2, (size - fitted.height) // 2)
    if fill is None:
        canvas.alpha_composite(fitted.convert("RGBA"), pos)
    elif "A" in fitted.getbands():
        fitted = fitted.convert("RGBA")
        canvas.paste(fitted, pos, fitted)
    else:
        canvas.paste(fitted.convert("RGB"), pos)
    return canvas


SAVE_FORMAT = {"jpeg": "JPEG", "png": "PNG", "webp": "WEBP"}


def _resolve_fill(bg: str, fmt: str) -> tuple[int, int, int] | None:
    if bg == "transparent":
        return None if fmt in ("png", "webp") else (255, 255, 255)
    if bg == "white":
        return (255, 255, 255)
    return tuple(int(bg[i : i + 2], 16) for i in (1, 3, 5))


def process_image(
    data: bytes,
    size: int,
    fmt: str,
    quality: int = 90,
    remove_bg: bool = False,
    bg: str = "white",
    bg_model: str = "fast",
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
        img = bg_removal.remove_background(img, mode=bg_model)
        fill = _resolve_fill(bg, fmt)
    else:
        fill = edge_color(img)
    square = make_square(img, size, fill)
    buf = io.BytesIO()
    square.save(buf, SAVE_FORMAT[fmt], quality=quality)
    return buf.getvalue()
