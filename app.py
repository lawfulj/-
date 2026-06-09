import io
import os
import uuid
import zipfile
from pathlib import Path

import numpy as np
from fastapi import FastAPI, File, Form, UploadFile
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image

BASE_DIR = Path(__file__).parent
UPLOAD_DIR = BASE_DIR / 'uploads'
PROCESSED_DIR = BASE_DIR / 'processed'
UPLOAD_DIR.mkdir(exist_ok=True)
PROCESSED_DIR.mkdir(exist_ok=True)

app = FastAPI(title='照片黑边裁剪')


def detect_border(img_array, tolerance=30):
    h, w = img_array.shape[:2]
    max_channel = np.max(img_array, axis=2)
    rows = np.any(max_channel > tolerance, axis=1)
    cols = np.any(max_channel > tolerance, axis=0)
    ri = np.where(rows)[0]
    ci = np.where(cols)[0]
    if len(ri) == 0 or len(ci) == 0:
        return 0, h - 1, 0, w - 1
    return int(ri[0]), int(ri[-1]), int(ci[0]), int(ci[-1])


def crop_image_bytes(image_bytes, tolerance=30):
    img = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    arr = np.array(img)
    top, bottom, left, right = detect_border(arr, tolerance)
    cropped = img.crop((left, top, right + 1, bottom + 1))
    buf = io.BytesIO()
    ext = 'PNG'
    cropped.save(buf, format=ext)
    buf.seek(0)
    return buf.getvalue()


@app.post('/api/crop')
async def api_crop(file: UploadFile = File(...), tolerance: int = Form(30)):
    orig_bytes = await file.read()
    result = crop_image_bytes(orig_bytes, tolerance)
    return Response(content=result, media_type='image/png',
                    headers={'Content-Disposition': f'attachment; filename="cropped_{Path(file.filename).stem}.png"'})


@app.post('/api/crop-batch')
async def api_crop_batch(files: list[UploadFile] = File(...), tolerance: int = Form(30)):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as zf:
        for f in files:
            orig_bytes = await f.read()
            result = crop_image_bytes(orig_bytes, tolerance)
            stem = Path(f.filename).stem
            zf.writestr(f'{stem}.png', result)
    buf.seek(0)
    return Response(content=buf.getvalue(), media_type='application/zip',
                    headers={'Content-Disposition': 'attachment; filename=cropped.zip'})


@app.post('/upload')
async def upload(photos: list[UploadFile] = File(...)):
    results = []
    for f in photos:
        if not f.filename:
            continue
        ext = os.path.splitext(f.filename)[1] or '.jpg'
        uid = uuid.uuid4().hex
        upload_name = f'{uid}{ext}'
        upload_path = UPLOAD_DIR / upload_name
        processed_name = f'{uid}_cropped{ext}'
        processed_path = PROCESSED_DIR / processed_name

        content = await f.read()
        with open(upload_path, 'wb') as wf:
            wf.write(content)

        img = Image.open(upload_path)
        orig_size = img.size
        arr = np.array(img.convert('RGB'))
        top, bottom, left, right = detect_border(arr)
        cropped = img.crop((left, top, right + 1, bottom + 1))
        cropped.save(processed_path)

        results.append({
            'id': uid,
            'filename': f.filename,
            'original': f'/uploads/{upload_name}',
            'processed': f'/processed/{processed_name}',
            'original_size': {'w': orig_size[0], 'h': orig_size[1]},
            'cropped_size': {'w': cropped.size[0], 'h': cropped.size[1]},
        })
    return {'photos': results}


@app.get('/uploads/{filename}')
async def get_upload(filename: str):
    return FileResponse(UPLOAD_DIR / filename)


@app.get('/processed/{filename}')
async def get_processed(filename: str):
    return FileResponse(PROCESSED_DIR / filename)


@app.get('/{rest:path}')
async def fallback(rest: str):
    static_file = BASE_DIR / 'static' / rest
    if static_file.is_file():
        return FileResponse(static_file)
    index_file = BASE_DIR / 'static' / 'index.html'
    if index_file.is_file():
        return FileResponse(index_file, media_type='text/html')
    return Response('Not Found', status_code=404)


if __name__ == '__main__':
    import uvicorn
    uvicorn.run('app:app', host='0.0.0.0', port=5000, reload=True)
