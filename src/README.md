# src

这里放 PPT 生成和验证代码。

当前结构：

- `build.js`：默认生成入口。新任务可以改写这里，或拆分到 `slides/` 后由这里调度。
- `theme.js`：颜色、字体、页面尺寸、页脚区域和稳定形状名。
- `layout.js`：安全区、网格、行列、等比 contain 等布局工具。
- `components.js`：标题、页脚来源、页码、卡片、数据块、信息图和引用台账组件。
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

普通用户不需要手动执行 `pnpm add`。维护者升级依赖或调整 `src/graphics/` 后，需要用真实 PPT 生成任务重新验证信息图渲染，并完成 PowerPoint 预览 QA。
