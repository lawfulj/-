# 📷 照片黑边裁剪工具

批量检测并裁剪图片四周的黑边，支持 JPG / PNG / WebP / BMP / TIFF。

**纯前端处理** — 图片不上传任何服务器，隐私安全。

## 在线使用（无需安装）

1. 打开浏览器访问本项目的 GitHub Pages 链接（如果有部署）
2. 或直接在本地运行（见下方）

## 本地运行

### 方法一：Python 运行（推荐）

确保已安装 Python 3.8+：

```bash
# 1. 下载本项目
git clone https://github.com/POPCAT/black-border-crop.git
cd black-border-crop

# 2. 安装依赖
pip install -r requirements.txt

# 3. 启动服务
python main.py
```

打开浏览器访问 **http://127.0.0.1:8000** 即可使用。

### 方法二：直接打开 HTML（最简单）

直接用浏览器打开 `static/index.html` 也能使用，所有功能正常（无需装 Python）。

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
