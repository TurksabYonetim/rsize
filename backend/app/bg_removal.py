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
