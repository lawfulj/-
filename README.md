# 📷 照片黑边裁剪工具

批量检测并裁剪图片四周的黑边，支持 JPG / PNG / WebP / BMP / TIFF。

**无需安装、无需编程基础**，下载就能用。
**纯前端处理** — 图片不上传任何服务器，隐私安全。

## 下载方式

# 🚀 给普通用户（推荐）

### 下载绿色版

> [⬇ 点击下载 黑边裁剪工具_绿色版.zip](黑边裁剪工具_绿色版.zip)

**使用方法：**
1. 下载上面的 zip 文件
2. 右键 → 解压到当前文件夹
3. 双击里面的 `黑边裁剪工具.exe`
4. 浏览器会自动打开，开始使用

全程无需安装任何东西，解压即用。

---

## 💻 给开发者

```bash
git clone https://github.com/POPCAT/black-border-crop.git
cd black-border-crop
pip install -r requirements.txt
python main.py
```

打开 http://127.0.0.1:8000 即可。

---


## 使用方法

| 步骤 | 操作 |
|------|------|
| ① | 拖拽图片到上传区，或点击选择文件（支持多选） |
| ② | 调整"黑边容差"（默认 15，值越大裁剪越激进） |
| ③ | 点击 **开始裁剪** |
| ④ | 点击缩略图对比原图 vs 裁剪结果 |
| ⑤ | 点击 **下载全部 (.zip)** |

### 容差说明

| 值 | 适用场景 |
|----|---------|
| 0~10 | 纯黑边框（扫描件、截图） |
| 15 | 默认值，适合大多数照片 |
| 25~30 | 压缩质量差的图片（边缘发灰） |


## 技术栈

- **前端**: 原生 HTML / CSS / JavaScript（Canvas API 处理图像）
- **后端**: FastAPI + uvicorn
- **图像处理**: NumPy + Pillow

## 项目结构

```
black-border-crop/
├── main.py              # FastAPI 后端（可选，仅批量处理需要）
├── requirements.txt     # Python 依赖
├── static/
│   └── index.html       # 前端页面（可直接打开）
└── README.md            # 本文件
```

## License

MIT
