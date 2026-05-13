# 安装者环境准备说明

这个文件给安装者或维护者使用，不需要交给普通 PPT 使用者阅读。

## 交付前需要安装

请先在用户电脑上安装并确认可用：

- Microsoft Office / PowerPoint 桌面版
- Node.js LTS
- pnpm
- Python 3
- Poppler for Windows（建议，需能运行 `pdftoppm`）
- MarkItDown（可选）
- Git（可选）

## 建议验证命令

```powershell
node -v
pnpm -v
python --version
pdftoppm -v
```

PowerPoint 需要能由桌面程序正常打开 PPT，并能导出幻灯片图片预览。

## 交付前收尾

环境装好后，请在模板目录中完成一次依赖安装和环境确认：

```powershell
pnpm install
node -v
pnpm -v
python --version
pdftoppm -v
```

确认无误后再交付给普通用户。用户拿到后应能直接把资料放进 `resources/` 并让 AI 生成 PPT，不需要再处理环境或依赖。
