import asyncio
import io
import re
import zipfile
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import bg_removal, storage
from .processing import UnsupportedImageError, process_image

BG_RE = re.compile(r"^(white|transparent|#[0-9a-fA-F]{6})$")
BG_ESZAMANLILIK = asyncio.Semaphore(2)
MAX_FILE_BYTES = 50 * 1024 * 1024
CLEANUP_INTERVAL = 600


async def _cleanup_loop():
    while True:
        await asyncio.sleep(CLEANUP_INTERVAL)
        await run_in_threadpool(storage.cleanup)


@asynccontextmanager
async def lifespan(app: FastAPI):
    gorev = asyncio.create_task(_cleanup_loop())
    yield
    gorev.cancel()


app = FastAPI(title="Rsize", lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/api/process")
async def process(
    file: UploadFile = File(...),
    size: int = Query(1080, ge=64, le=8192),
    format: Literal["jpeg", "png", "webp"] = Query("jpeg"),
    quality: int = Query(90, ge=1, le=100),
    remove_bg: bool = Query(False),
    bg: str = Query("white"),
    bg_model: str = Query("fast"),
):
    if not BG_RE.fullmatch(bg):
        raise HTTPException(422, "Geçersiz arka plan: white, transparent veya #RRGGBB olmalı")
    if bg_model not in bg_removal.MODELLER:
        raise HTTPException(422, "Geçersiz model: fast veya quality olmalı")
    if file.size is not None and file.size > MAX_FILE_BYTES:
        raise HTTPException(413, "Dosya 50 MB sınırını aşıyor")
    data = await file.read()
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(413, "Dosya 50 MB sınırını aşıyor")
    try:
        if remove_bg:
            # Bekleyenler event loop'ta park eder — threadpool token'ı tutmazlar
            async with BG_ESZAMANLILIK:
                cikti = await run_in_threadpool(process_image, data, size, format, quality, remove_bg, bg, bg_model)
        else:
            cikti = await run_in_threadpool(process_image, data, size, format, quality, remove_bg, bg, bg_model)
    except UnsupportedImageError:
        raise HTTPException(415, f"'{file.filename}' desteklenmeyen veya bozuk bir görsel")
    rid = await run_in_threadpool(storage.save, cikti, format)
    return {"id": rid, "size": size, "format": format}


@app.get("/api/result/{rid}")
async def result(rid: str):
    p = storage.find(rid)
    if p is None:
        raise HTTPException(404, "Sonuç bulunamadı veya süresi doldu")
    return FileResponse(
        p,
        media_type=storage.MEDIA_TYPES[p.suffix],
        filename=f"kare-{rid[:8]}{p.suffix}",
    )


class ZipIstek(BaseModel):
    ids: list[str] = Field(max_length=100)


@app.post("/api/zip")
async def zip_indir(istek: ZipIstek):
    yollar = [p for rid in istek.ids if (p := storage.find(rid)) is not None]
    if not yollar:
        raise HTTPException(404, "İndirilecek sonuç bulunamadı")

    def _ziple() -> bytes:
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_STORED) as zf:
            for p in yollar:
                zf.write(p, arcname=f"kare-{p.stem[:8]}{p.suffix}")
        return buf.getvalue()

    veri = await run_in_threadpool(_ziple)
    return Response(
        veri,
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="rsize-kare.zip"'},
    )


_DIST = Path(__file__).resolve().parent.parent / "static"
if _DIST.exists():
    app.mount("/", StaticFiles(directory=_DIST, html=True), name="spa")
