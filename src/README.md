# src

这里放 PPT 生成和验证代码。

当前结构：

- `build.js`：默认生成入口。新任务可以改写这里，或拆分到 `slides/` 后由这里调度。
- `theme.js`：颜色、字体、页面尺寸、页脚区域和稳定形状名。
- `layout.js`：安全区、网格、行列、等比 contain 等布局工具。
- `components.js`：标题、页脚来源、页码、卡片、数据块、信息图和引用台账组件。
- `assets.js` / `visual-assets.js`（可选）：统一管理真实资料图、图标库 SVG/PNG、程序化装饰、AI 生成示意图、HTML/CSS 渲染图片的选择、缓存和插入。
- `graphics/`：AntV Infographic 信息图渲染能力，输出 PNG/SVG 后插入 PPT。
- `verify.js`：PPTX 结构检查、PowerPoint 预览导出和 QA 日志入口。

常用命令：

```powershell
pnpm run check
pnpm run build
pnpm run verify
```

## 内置信息图能力

模板已内置 AntV Infographic，用于生成复杂流程图、时间线、对比图、架构图、分层模型和数据叙事页。PptxGenJS 仍是主 PPT 生成框架，负责页面、标题、正文、页脚、来源脚注和最终 PPTX 输出。

信息图默认渲染为 PNG 后插入 PPT，以保证 PowerPoint 兼容性。SVG 可以作为开发调试或后续增强，但交付前必须用 PowerPoint 导出预览复查。

## 视觉增强

生成页面时不应只堆文字。正文页优先使用 `resources/` 中的真实图片、截图、图表和 Logo；没有合适资料图时，使用统一风格图标、程序化 SVG/PNG 装饰、数据卡或 HTML/CSS 渲染模块增强页面。封面、章节页、过渡页和结束页可以少量使用 AI 生成示意图或抽象背景。

图标库 SVG（例如 Lucide）进入 PPT 前优先渲染为 PNG，再通过 PptxGenJS `slide.addImage()` 插入，避免 PowerPoint 版本差异导致 SVG 线条、颜色或导出预览异常。AI 生成图片只能作为示意、氛围或背景，不能替代医学、政策、标准、数据或真实案例证据。

普通用户不需要手动执行 `pnpm add`。维护者升级依赖或调整 `src/graphics/` 后，需要用真实 PPT 生成任务重新验证信息图渲染，并完成 PowerPoint 预览 QA。
