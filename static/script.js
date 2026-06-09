(() => {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const gallery = document.getElementById('gallery');
    const loading = document.getElementById('loading');
    const message = document.getElementById('message');
    const btnUpload = document.getElementById('btnUpload');
    const btnDownloadZip = document.getElementById('btnDownloadZip');
    const btnDownloadSelected = document.getElementById('btnDownloadSelected');
    const selectAllWrap = document.getElementById('selectAllWrap');
    const checkAll = document.getElementById('checkAll');

    let allPhotos = [];

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', e => { e.preventDefault(); dropZone.classList.remove('dragover'); handleFiles(e.dataTransfer.files); });
    fileInput.addEventListener('change', e => handleFiles(e.target.files));
    btnUpload.addEventListener('click', () => fileInput.click());

    function handleFiles(files) {
        if (!files.length) return;
        loading.style.display = 'block';
        message.style.display = 'none';
        btnUpload.disabled = true;

        const formData = new FormData();
        for (const f of files) formData.append('photos', f);

        fetch('/upload', { method: 'POST', body: formData })
            .then(r => r.json())
            .then(data => {
                allPhotos = data.photos;
                renderGallery(allPhotos);
                btnUpload.disabled = false;
                selectAllWrap.style.display = 'flex';
                btnDownloadZip.style.display = 'inline-block';
                btnDownloadSelected.style.display = 'inline-block';
                checkAll.checked = true;
            })
            .catch(err => { alert('上传失败: ' + err.message); })
            .finally(() => { loading.style.display = 'none'; fileInput.value = ''; });
    }

    function downloadBlob(url, filename) {
        fetch(url)
            .then(r => { if (!r.ok) throw new Error('fail'); return r.blob(); })
            .then(blob => {
                const oUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = oUrl;
                a.download = filename.replace(/[\\/:"*?<>|]/g, '_');
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(oUrl), 10000);
            })
            .catch(() => {
                const a = document.createElement('a');
                a.href = url;
                a.download = filename.replace(/[\\/:"*?<>|]/g, '_');
                a.click();
            });
    }

    function renderGallery(photos) {
        gallery.innerHTML = '';
        message.style.display = 'none';

        photos.forEach((p, idx) => {
            p.selected = true;
            const card = document.createElement('div');
            card.className = 'card';

            card.innerHTML = `
                <div class="card-header">
                    <span class="name">${escHtml(p.filename)}</span>
                    <span class="badge">${p.cropped_size.w}×${p.cropped_size.h}</span>
                </div>
                <div class="comparison" data-idx="${idx}">
                    <img src="${p.original}" alt="after">
                    <div class="before" style="width:50%">
                        <img src="${p.original}" alt="before">
                    </div>
                    <div class="slider"></div>
                </div>
                <div class="card-footer">
                    <span>${p.original_size.w}×${p.original_size.h} → ${p.cropped_size.w}×${p.cropped_size.h}</span>
                    <span>
                        <label><input type="checkbox" class="photo-check" data-idx="${idx}" checked> 选中</label>
                        <button class="btn-dl" data-idx="${idx}">下载</button>
                    </span>
                </div>
            `;

            gallery.appendChild(card);

            const comp = card.querySelector('.comparison');
            const before = comp.querySelector('.before');
            let dragging = false;

            const onMove = e => {
                if (!dragging) return;
                const rect = comp.getBoundingClientRect();
                let x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
                x = Math.max(0, Math.min(rect.width, x));
                before.style.width = (x / rect.width * 100) + '%';
                comp.querySelector('.slider').style.left = (x / rect.width * 100) + '%';
            };

            comp.addEventListener('mousedown', () => dragging = true);
            comp.addEventListener('touchstart', () => dragging = true, { passive: true });
            document.addEventListener('mousemove', onMove);
            document.addEventListener('touchmove', onMove, { passive: true });
            document.addEventListener('mouseup', () => dragging = false);
            document.addEventListener('touchend', () => dragging = false);

            card.querySelector('.photo-check').addEventListener('change', e => {
                allPhotos[idx].selected = e.target.checked;
                updateCheckAll();
            });

            card.querySelector('.btn-dl').addEventListener('click', () => {
                downloadBlob(p.processed, 'cropped_' + p.filename);
            });
        });

        setTimeout(() => {
            document.querySelectorAll('.comparison img:first-child').forEach((img, i) => {
                if (allPhotos[i]) img.src = allPhotos[i].processed;
            });
        }, 100);
    }

    function updateCheckAll() {
        checkAll.checked = allPhotos.every(p => p.selected);
    }

    checkAll.addEventListener('change', () => {
        allPhotos.forEach(p => p.selected = checkAll.checked);
        document.querySelectorAll('.photo-check').forEach(cb => cb.checked = checkAll.checked);
    });

    btnDownloadZip.addEventListener('click', async () => {
        const selected = allPhotos.filter(p => p.selected);
        if (!selected.length) return alert('请至少选择一张照片');

        const formData = new FormData();
        try {
            const blobs = await Promise.all(selected.map(p =>
                fetch(p.original).then(r => r.blob())
            ));
            blobs.forEach((blob, i) => formData.append('files', blob, selected[i].filename));
        } catch {
            return alert('下载失败，无法获取原图');
        }

        try {
            const r = await fetch('/api/crop-batch?tolerance=30', { method: 'POST', body: formData });
            if (!r.ok) throw new Error('fail');
            const blob = await r.blob();
            const oUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = oUrl;
            a.download = 'cropped.zip';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(oUrl), 10000);
        } catch {
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = '/api/crop-batch?tolerance=30';
            form.enctype = 'multipart/form-data';
            document.body.appendChild(form);
            form.submit();
            document.body.removeChild(form);
        }
    });

    btnDownloadSelected.addEventListener('click', () => {
        const selected = allPhotos.filter(p => p.selected);
        if (!selected.length) return alert('请至少选择一张照片');
        selected.forEach((p, i) => {
            setTimeout(() => downloadBlob(p.processed, 'cropped_' + p.filename), i * 400);
        });
    });

    function escHtml(s) {
        const d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }
})();
