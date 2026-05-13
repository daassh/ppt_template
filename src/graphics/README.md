# 内置信息图能力

本目录用于把 AntV Infographic 渲染成 PPT 可插入的图片资产。它是模板的内置高级视觉能力，不是普通用户需要单独学习或手动安装的工具。

## 什么时候使用

适合：

- 流程图、时间线、步骤链路。
- 对比图、SWOT、矩阵、四象限。
- 架构图、分层模型、职责结构。
- 数据叙事页和复杂信息组织页。

不适合：

- 普通标题、页脚、来源脚注。
- 长段正文和必须被 PPT 文本抽取识别的关键信息。
- 需要用户在 PowerPoint 里逐字编辑的信息。

这些内容优先用 PptxGenJS 原生文本和形状生成。

生成 PPT 时，只要页面包含流程、时间线、对比、架构、层级或数据叙事，AI 应优先尝试使用本目录的渲染器生成 PNG。跳过时需要在 QA 记录中写明原因。

## 使用方式

渲染器入口：

```powershell
node src/graphics/infographic-renderer.js --config path/to/config.json --out workspace/preview/graphics/example.png
```

配置文件可以传入 `syntax` 或 `infographicOptions`：

```json
{
  "width": 1280,
  "height": 720,
  "format": "png",
  "dpr": 2,
  "syntax": "infographic list-row-simple-horizontal-arrow\ndata\n  lists\n    - label Step 1\n      desc Start"
}
```

默认输出 PNG，优先保证 PowerPoint 兼容性。当前 AntV Infographic 的 SVG 会包含 `foreignObject` 文本，PowerPoint 可能在导出预览时丢失文字；因此 SVG 只能作为兼容性实验或特定页面的备选，不能作为默认交付格式。只有 PowerPoint 导出预览确认文字、图形、字体都完整时，才允许使用 SVG。

## 尺寸规则：禁止拉伸

PPT 宽屏页固定为 13.333 x 7.5 英寸。信息图插入 PPT 时，必须保证 AntV Infographic 的渲染画布比例与 PPT 插入框比例一致。

正式生成 PPT 时，应先根据当前页面设计确定信息图插入区域，再用该区域反推渲染画布尺寸。不要把验证样张或评估用 gallery 的布局当成正式页面规则。

推荐做法：

```js
const box = { x: 0.6, y: 1.25, w: 12.1, h: 5.25 };
const pxPerInch = 160;
const renderSize = {
  width: Math.round(box.w * pxPerInch),
  height: Math.round(box.h * pxPerInch),
};
```

也可以直接使用渲染器提供的辅助函数：

```js
const { renderSizeForPptBox, containImageInBox } = require('./graphics/infographic-renderer');
```

然后用 `renderSize.width` 和 `renderSize.height` 渲染信息图，并用同一个 `box` 插入 PPT。不要把 16:9 图片强行塞进非 16:9 的区域；如果现有图片比例不同，必须用 `containImageInBox()` 等比缩放并居中留白，不能同时指定会改变比例的 `w` 和 `h`。

## 浏览器要求

渲染器使用 `playwright-core` 调用本机 Chromium 兼容浏览器，查找顺序：

1. `PPT_TEMPLATE_BROWSER`
2. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`
3. `BROWSER_PATH`
4. Windows 常见 Edge / Chrome 安装路径

如果找不到浏览器，按错误提示安装 Microsoft Edge/Chrome，或设置 `PPT_TEMPLATE_BROWSER`。

## 验证

维护者升级依赖或调整渲染器后，至少运行：

```powershell
pnpm install
node --check src/graphics/infographic-renderer.js
```

随后用真实 PPT 生成任务验证：生成 PPT 到 `output/`，用 PowerPoint 导出预览，检查是否拉伸、清晰度、字体、遮挡、边距、页脚和来源脚注；如果 SVG 页文字缺失，应记录为 SVG 不可用于默认交付。
