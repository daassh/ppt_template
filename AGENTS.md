# PPT 自动生成项目 AI 工作规范

本项目面向不懂开发的用户。用户只需要把资料放进 `resources/`，告诉 AI 要生成或修改 PPT；AI 负责检查环境、安装项目依赖、生成文件、导出预览、修复问题，并把成品保存到 `output/`。

## 1. 启动流程

1. 先阅读本文件和 `README.md`。
2. 检查目录结构是否存在：`resources/`、`src/`、`output/`、`workspace/preview/`、`workspace/unpacked/`、`workspace/logs/`。缺失时创建。
3. 如果 `workspace/logs/environment-check.md` 不存在，或用户说明换了电脑/环境，做一次完整环境检查并写入该文件。
4. 如果环境检查日志已存在，后续会话只做轻量复核：确认 Node.js、pnpm、Python、PowerPoint 仍可运行。
5. 用户未指定 PPT 时，默认选择 `output/` 中修改时间最新的 `.pptx` 继续处理；如果没有输出文件，则根据 `resources/` 中资料新建 PPT。

## 2. 目录约定

- `resources/`：用户提供的原始资料，例如 PDF、Word、Excel、图片、院内模板、Logo、参考资料。
- `src/`：PPT 生成和验证代码。
- `output/`：最终或阶段性 `.pptx` 成品。
- `workspace/preview/`：每次导出的幻灯片图片预览。
- `workspace/unpacked/`：解包 PPTX 后的临时检查文件。
- `workspace/logs/`：环境检查、会话摘要、QA 记录、问题清单。
- 项目根目录只保留入口说明、依赖清单和必要配置，不放 `ppt_preview_xxx`、`ppt_unzip_check` 这类临时目录。

## 3. 环境与依赖

运行环境默认是 Windows，且电脑会安装 Microsoft Office / PowerPoint 桌面版。不要把 LibreOffice 作为要求。

必须可用：

- Microsoft PowerPoint：真实打开 PPT、导出每页预览图、验证兼容性。
- Node.js + pnpm：运行 PptxGenJS 和内置信息图渲染能力。pnpm 是本项目默认包管理器；npm 只作为 pnpm 不可用时的兜底。
- Python 3：辅助读取资料、检查文件、运行验证脚本。

建议可用：

- Poppler for Windows：提供 `pdftoppm`，用于 PDF 转图片或备用视觉检查。

可选：

- MarkItDown：用于文本抽取和内容 QA。缺失时不要停止工作，可改用 PPTX 解包 XML、PowerPoint 导出预览等方式检查。
- Git：普通用户不需要接触。AI 或维护者可把它当作版本保险，但不得要求普通用户学习或操作 Git。

内置依赖：

- PptxGenJS：主 PPT 生成框架。
- AntV Infographic：复杂流程图、时间线、对比图、架构图、分层模型和数据叙事页的信息图渲染能力。
- playwright-core：调用本机 Microsoft Edge / Chrome 渲染信息图。优先使用 Edge；找不到时可使用 Chrome，或由维护者设置 `PPT_TEMPLATE_BROWSER` 指向 Chromium 兼容浏览器。

可按任务启用的视觉增强依赖：

- Lucide / Iconify / Material Icons 等图标库：用于标题、卡片、目录、结论、风险、建议、能力模块等页面的小图标。为保证 PowerPoint 兼容性，优先把 SVG 渲染为 PNG 后插入 PPT。
- sharp / resvg / playwright-core：用于把 SVG、HTML/CSS 视觉模块或图标渲染成 PNG。若项目已能用 Edge/Chrome 渲染，优先复用 playwright-core，避免重复引入工具。
- AI 图片生成能力：仅用于封面、章节页、结束页、示意插画、抽象背景或氛围图，不得作为医学、政策、标准、数据事实的证据。

普通用户不需要手动执行 `pnpm add`。维护者如新增或升级依赖，必须更新 `package.json` 和 `pnpm-lock.yaml`，并重新完成生成与 PowerPoint 预览 QA。

如果项目依赖缺失，AI 应优先使用 pnpm 自动安装，例如：

```powershell
pnpm install
python -m pip install "markitdown[pptx]"
```

如果 pnpm 不存在，先尝试通过 Corepack 启用或安装 pnpm；仍失败时再临时使用 npm，并在日志中说明。MarkItDown 安装失败不应阻断 PPT 生成；记录原因即可。

外网访问、pnpm、npm 或 pip 下载失败时，先尝试代理：

```powershell
$env:HTTP_PROXY="http://127.0.0.1:10809"
$env:HTTPS_PROXY="http://127.0.0.1:10809"
```

必要时再提示用户手动安装。

## 4. 输出命名与版本规则

- 新生成的 PPT 必须写入 `output/`。
- 新文件名必须带年月日时分秒后缀：`项目名_yyyyMMdd_HHmmss.pptx`。
- 不要覆盖旧 PPT。遇到 PowerPoint、OneDrive 或同步软件占用文件导致 `EBUSY` 时，直接生成新的时间戳版本。
- 新会话默认操作 `output/` 中最新的 `.pptx`，除非用户明确指定其他文件。
- 临时预览目录建议按输出文件名命名，例如 `workspace/preview/项目名_yyyyMMdd_HHmmss/`。

## 5. 代码维护规则

- 不要让单个 `make_xxx_ppt.js` 无限增长。
- 新项目不要把脚本名绑定到具体主题，例如不要新增 `make_geriatrics_standard_ppt.js` 这类一次性巨型脚本。
- 推荐结构：
  - `src/build.js`：入口，读取配置并生成 PPT。
  - `src/theme.js`：颜色、字体、页面尺寸、公共样式。
- `src/components.js`：卡片、页脚、图标、图表、流程等通用组件。
- `src/assets.js` 或 `src/visual-assets.js`：可选，用于统一管理真实资料图、图标、AI 生成图片、SVG 装饰和 HTML/CSS 渲染图片的选择、缓存、裁剪与插入。
- `src/graphics/`：AntV Infographic 渲染器，把复杂信息图输出为 PNG/SVG 供 PPT 插入。
- `src/slides/`：按章节组织页面内容。
- `src/verify.js`：页数、文本、预览导出、解包检查等验证工具。
- 修改旧脚本时保持小步修改，避免顺手重构无关逻辑。

## 6. 内容与引用规则

- PPT 内容必须基于 `resources/` 中的资料和可核验来源。
- 医学、政策、标准、指南类内容不能杜撰。
- 可以扩展解释，但扩展内容必须来自权威政策、行业标准、指南、教材、专业组织或同行评议文献。
- 建议性内容必须明确写成“实施建议”“落地提示”“可选做法”，不得伪装成强制标准条款。
- 每页页脚应尽量注明本页内容对应的具体来源位置。用户提供资料优先写：`来源：文件名，章/节/条/页码/表号/图号`，例如 `来源：护理规范.pdf，第3章3.2节，p.18`。
- 网络或外部资料优先写：`来源：机构/作者，标题或页面名，发布日期或访问日期，URL或域名`。如果页脚空间不足，可以写短引用，完整 URL 放到最后的引用台账。
- 同一页引用多个来源时，页脚保留 1-3 个最关键来源，详细来源放最后的来源清单或 `workspace/logs/` 引用台账。
- 如果某页只是目录、过渡页、封面、结束页，或内容完全由用户口头要求生成且没有可核验资料来源，可以不写来源脚注；不得为了“每页有来源”而编造来源。
- 最后一页或附录应有来源清单/引用台账，记录文件名、章节点/页码、网络来源、访问日期，以及对应使用的幻灯片页码。

## 7. PPT 生成注意事项

- 使用 PptxGenJS 时，所有线条和形状尺寸必须为正值。不要生成负宽度或负高度线条，PowerPoint 可能判定文件损坏。
- 不要只做文字堆叠。每页应尽量有图形、图标、表格、流程、对比、数据或视觉结构。
- 生成每一页时，必须先判断该页需要哪一种视觉增强方式。除目录、引用清单、版权页等少数特殊页面外，不应生成纯文字页。
- 视觉增强优先级为：`resources/` 中的真实资料图片、截图、图表、Logo > 统一风格图标 > 程序化 SVG/PNG 装饰符号 > HTML/CSS/Canvas 渲染的视觉模块 > AI 生成示意图或背景图。
- 正文页优先使用真实资料图、图标、SVG 装饰、数据卡、对比卡等稳定元素；封面、章节页、过渡页、结束页可少量使用 AI 生成图片或抽象背景。
- AI 生成图片必须定位为“示意图”“氛围图”或“背景图”，不能用来表达医学事实、政策条款、标准要求、统计数据或真实案例细节。必要时在页脚或日志中标注“AI 生成示意图”。
- 图标优先使用统一图标库或项目内封装，不要每页临时画风不一致的小图。Lucide 等 SVG 图标可以作为来源，但交付时优先渲染为 PNG 后用 `slide.addImage()` 插入，以减少不同 PowerPoint 版本中的 SVG 兼容问题。
- 程序化 SVG/PNG 装饰适合生成章节编号、圆形底座、徽章、角标、浅色纹理、水印、标签条和主题符号；不得让装饰元素抢正文层级或干扰阅读。
- 使用用户资料图片时，应优先做等比裁剪、圆角/边框/蒙版、说明标签、低干扰阴影或背景承托，让图片像页面的一部分，而不是直接贴图。
- 复杂流程、时间线、对比、架构、分层模型、数据叙事页必须优先使用 `src/graphics/` 的 AntV Infographic 渲染为 PNG 后插入 PPT。PNG 是默认交付格式。
- 只要整份 PPT 中出现上述页型，至少应有 1 页使用 AntV Infographic；如果没有使用，必须在 `workspace/logs/` 的 QA 记录中说明具体原因，例如依赖缺失、浏览器不可用、内容不适合信息图模板，不能无说明地跳过。
- SVG 只能作为兼容性实验或特定页面备选。AntV Infographic 的 SVG 可能包含 `foreignObject` 文本，PowerPoint 导出预览时可能丢字；只有导出预览确认文字和图形完整时才可交付 SVG。
- 信息图禁止拉伸。渲染画布比例必须和 PPT 插入框比例一致，例如插入框为 `w=12.1, h=5.25`，渲染尺寸应按同一比例计算为 `1936x840` 这类尺寸；不要把 16:9 图片强行塞进非 16:9 区域。
- 正式 PPT 应根据页面版式确定信息图插入区域，再反推信息图渲染尺寸。不要把验证样张或评估用 gallery 的布局当成正式页面规则。
- 如果已有信息图图片比例和插入框不一致，必须等比缩放并居中留白，可以使用 `containImageInBox()` 计算放置区域，不能同时指定会改变比例的 `w` 和 `h`。
- 普通标题、页脚、来源脚注、长段正文、关键结论文字应优先用 PptxGenJS 原生文本生成，便于 PowerPoint 编辑、文本抽取和内容 QA。
- 每次使用信息图后，必须通过 PowerPoint 导出预览检查是否拉伸、清晰度、中文字体、遮挡、边距、页脚碰撞和来源缺失。

## 8. 版式对齐与间距规则

生成 PPT 时必须按可检查的版式规则执行，不允许只凭感觉摆放。

- PPT 默认用于投影播放，文字必须优先保证远距离可读。正文建议不小于 12pt；卡片说明、图表标签、表格内容建议不小于 10.5pt；页脚来源和页码不得小于 8pt。只有版权声明、极短注释等非关键信息可以接近下限。
- 标题建议 24pt 以上，章节标题建议 18pt 以上，关键数字或结论应显著大于正文。不要为了塞更多文字把字号压小，应减少文字、拆页或改成图表/流程。
- 表格不适合承载密集长文。若表格内容需要低于 10.5pt 才能放下，必须拆成多页、精简字段或改为卡片/列表。
- 信息图、截图、导入图片中的文字也要按投影可读性检查；如果预览图中文字明显小于正文下限，应放大、裁剪、重绘或改用 PPT 原生文本。
- 页面应使用统一坐标体系。宽屏 PPT 按 13.333 x 7.5 英寸计算，正文安全区建议为 `x=0.55..12.78`、`y=0.35..6.85`；页脚和来源区保留在底部，不要让正文进入。
- 同一页中同级元素必须对齐到相同的 `x`、`y`、`w` 或 `h`。2 列、3 列、卡片组、流程节点、图标组必须通过公式计算坐标，不要手写一堆近似值。
- 同一组卡片必须等宽、等高、等间距。横向间距建议不小于 0.25 英寸，纵向间距建议不小于 0.20 英寸；不同组之间建议不小于 0.35 英寸。
- 圆形序号、图标底座、流程节点等必须水平和垂直居中。图标或编号相对底座的偏差肉眼可见时必须修正。
- 横向卡片中的图标、标题、说明必须按中轴线或固定基线对齐。标题多行时，说明文字和图标位置也要重新计算，不能沿用单行标题坐标。
- 页面标题、章节标题、正文区、页脚必须有固定层级。标题不应压到主内容，主内容不应压到页脚、来源脚注、Logo 或装饰线。
- 文本框必须预留足够高度，禁止文字被裁切、溢出或与相邻元素重叠。中文正文不宜靠近框边，文本框 margin/padding 要统一。
- 表格、流程、对比卡、时间线和信息图都必须留出外边距。任何主要元素距离幻灯片边缘建议不小于 0.35 英寸，正文型页面建议不小于 0.5 英寸。
- 如果使用图片或信息图，必须等比缩放。需要填充固定区域时，只能使用裁剪或居中留白，不能改变纵横比。
- 生成脚本中应优先写布局常量和辅助函数，例如 `SLIDE_W`、`SLIDE_H`、`MARGIN_X`、`FOOTER_Y`、`gap`、`cardW`，避免分散魔法数字。

## 9. AntV Infographic 使用流程

当页面适合使用信息图时，按以下流程执行：

1. 先确定 PPT 页面中的信息图插入框，例如 `{ x: 0.6, y: 1.3, w: 12.1, h: 4.9 }`。
2. 用 `src/graphics/infographic-renderer.js` 的 `renderSizeForPptBox()` 按插入框反推渲染尺寸。
3. 准备 AntV Infographic syntax 或 `infographicOptions`，并渲染 PNG 到 `workspace/preview/graphics/当前输出文件名/`。
4. 用 PptxGenJS `slide.addImage({ path, x, y, w, h })` 插入同一比例的 PNG。
5. 页标题、正文关键结论、来源脚注仍用 PptxGenJS 原生文本生成，不要只放进信息图图片里。
6. PowerPoint 导出预览后，重点检查信息图是否被拉伸、文字是否清晰、是否与脚注或页面元素碰撞。
7. QA 记录必须写明是否使用 AntV Infographic、使用的页面、输出 PNG 路径；如未使用则写明原因。

PptxGenJS 调用示例：

```js
const path = require('node:path');
const {
  renderInfographic,
  renderSizeForPptBox,
} = require('./graphics/infographic-renderer');

const box = { x: 0.6, y: 1.3, w: 12.1, h: 4.9 };
const size = renderSizeForPptBox(box);
const graphic = await renderInfographic({
  width: size.width,
  height: size.height,
  dpr: 2,
  format: 'png',
  outputPath: path.join('workspace', 'preview', 'graphics', outputBaseName, 'process.png'),
  syntax: `infographic sequence-steps-simple
data
  title 实施流程
  sequences
    - label 收集资料
      desc 放入 resources
    - label 生成结构
      desc 提取并组织内容
    - label 导出预览
      desc PowerPoint 检查`,
});

slide.addImage({ path: graphic.outputPath, ...box });
```

## 10. QA 必做流程

每次生成或修改 PPT 后都要重新检查，环境检查可以少做，质量检查不能省。

至少完成：

1. 语法或脚本检查，例如 `pnpm exec node --check src/build.js`。
2. 生成 PPT 到 `output/`，文件名带时间戳。
3. 检查 PPTX zip 结构和幻灯片页数。
4. 使用 PowerPoint 导出每页预览图到 `workspace/preview/`。
5. 逐页或重点页检查：遮挡、溢出、错位、低对比、页脚碰撞、来源缺失、空页、错序。
6. 必须检查版式对齐：同级元素是否等宽等高、列/行是否对齐、图标和圆形序号是否居中、间距是否一致、标题/正文/页脚是否进入各自安全区。
7. 必须检查文本盒：是否裁字、过度换行、贴边、压住装饰线或脚注；多行标题是否导致下方元素仍使用旧坐标。
8. 必须检查投影可读性：正文是否不小于 12pt，卡片说明/表格/图表标签是否不小于 10.5pt，页脚是否不小于 8pt；若字号过小，必须拆页或精简。
9. 必须检查图片和信息图：是否等比缩放、是否被拉伸、是否清晰、是否有足够外边距，图片内文字是否可读。
10. 必须检查视觉增强是否恰当：每页是否有合适的图标、图片、符号、表格、数据卡或视觉结构；图标风格是否统一；AI 生成图是否只作为示意或背景；是否存在装饰过多、喧宾夺主或与主题无关的图片。
11. 必须检查引用脚注：是否具体到文件名和章节点/页码/条款，网络来源是否有机构/标题/日期/URL，是否存在无来源却伪造来源的情况。
12. 至少完成一次“发现问题 -> 修正 -> 复查”的闭环。若第一轮没有发现问题，也要再批判性检查一次。
13. 在 `workspace/logs/` 记录本次输出文件、预览目录、发现的问题、修正动作、引用台账、视觉增强使用情况和最终状态。

PowerPoint 是本项目的主验收工具；Poppler 和 MarkItDown 只是辅助。
