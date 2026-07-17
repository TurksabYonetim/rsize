import os
import re
import time
import uuid
from pathlib import Path

BASE_DIR = Path(os.environ.get("RSIZE_TMP", "/tmp/rsize"))
TTL_SECONDS = 3600
EXT = {"jpeg": "jpg", "png": "png", "webp": "webp"}
MEDIA_TYPES = {".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}
_ID_RE = re.compile(r"[0-9a-f]{32}")


def save(data: bytes, fmt: str) -> str:
    BASE_DIR.mkdir(parents=True, exist_ok=True)
    rid = uuid.uuid4().hex
    (BASE_DIR / f"{rid}.{EXT[fmt]}").write_bytes(data)
    return rid


def find(rid: str) -> Path | None:
    if not _ID_RE.fullmatch(rid):
        return None
    for p in BASE_DIR.glob(f"{rid}.*"):
        return p
    return None


def cleanup(max_age: int = TTL_SECONDS) -> int:
    if not BASE_DIR.exists():
        return 0
    simdi = time.time()
    silinen = 0
    for p in BASE_DIR.iterdir():
        try:
            if p.is_file() and simdi - p.stat().st_mtime > max_age:
                p.unlink(missing_ok=True)
                silinen += 1
        except FileNotFoundError:
            continue  # dosya tarama sırasında başka süreçte silindi
    return silinen
