import io
import os
import tempfile
import zipfile
from pathlib import Path

import numpy as np
from fastapi import FastAPI, File, Form, UploadFile
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image

app = FastAPI(title="Black Border Crop Tool")


def detect_border(img_array, tolerance=15):
    h, w = img_array.shape[:2]
    max_channel = np.max(img_array, axis=2)
    rows = np.any(max_channel > tolerance, axis=1)
    cols = np.any(max_channel > tolerance, axis=0)
    ri = np.where(rows)[0]
    ci = np.where(cols)[0]
    if len(ri) == 0 or len(ci) == 0:
        return 0, h - 1, 0, w - 1
    return int(ri[0]), int(ri[-1]), int(ci[0]), int(ci[-1])


def crop_image_bytes(image_bytes, tolerance):
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    arr = np.array(img)
    top, bottom, left, right = detect_border(arr, tolerance)
    if bottom - top < 50 or right - left < 50:
        return None
    cropped = img.crop((left, top, right + 1, bottom + 1))
    buf = io.BytesIO()
    cropped.save(buf, format="PNG")
    buf.seek(0)
    return buf.getvalue()


@app.post("/api/crop")
async def api_crop(file: UploadFile = File(...), tolerance: int = Form(15)):
    orig_bytes = await file.read()
    result = crop_image_bytes(orig_bytes, tolerance)
    if result is None:
        return Response("Image too small after crop", status_code=400)
    return Response(content=result, media_type="image/png")


@app.post("/api/crop-batch")
async def api_crop_batch(files: list[UploadFile] = File(...), tolerance: int = Form(15)):
    buf = io.BytesIO()
    results = []
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for f in files:
            orig_bytes = await f.read()
            result = crop_image_bytes(orig_bytes, tolerance)
            if result is not None:
                stem = Path(f.filename).stem
                zf.writestr(f"{stem}.png", result)
                results.append((f.filename, stem + ".png"))
    buf.seek(0)
    return Response(content=buf.getvalue(), media_type="application/zip",
                    headers={"Content-Disposition": "attachment; filename=cropped.zip"})


app.mount("/", StaticFiles(directory="static", html=True), name="static")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
