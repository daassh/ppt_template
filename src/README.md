# src

这里放 PPT 生成和验证代码。

## 代码结构边界

- `build.js`：默认生成入口，只负责创建 PPT、读取配置、调用页面模块和写出文件。
- `theme.js`：颜色、字体、页面尺寸、页脚区域和稳定形状名。
- `layout.js`：安全区、网格、行列、等比缩放和布局辅助函数。
- `components.js`：标题、页脚来源、页码、卡片、数据块、信息图和引用台账组件。
- `graphics/`：AntV Infographic 信息图渲染能力，输出 PNG/SVG 后插入 PPT。
- `verify.js`：PPTX 结构检查、PowerPoint 预览导出和 QA 日志入口。
- `slides/`、`content/`、`assets.js` / `visual-assets.js`：用于正式项目拆分页面、内容和视觉资产。

维护时请把 `build.js` 当作总控入口，不要把整套页面内容堆在这里。页面函数、大段业务文案、长表格数据和一次性主题逻辑应拆到 `slides/` 或 `content/`。

常用命令：

```powershell
pnpm run check
pnpm run build
pnpm run verify
```

## 已有代码护栏

当前已落地的生成期护栏：

- `components.js`
  - 页脚区边界检查：卡片、统计块、原生图片、信息图 box 不得侵入页脚来源区。
  - 容器包含检查：竖条、色带、背景框等装饰容器与其内部文本布局必须保持包含关系，避免“内容超出容器视觉归属区”。
  - 信息图来源映射文本检查：信息图文案不得出现“对应第X条”“对应来源”“依据××条”等文字。
- `layout.js`
  - 正尺寸和正 box 校验：基础布局函数禁止非正值宽高。
  - 等比 contain 计算：插图按比例放入目标区域，避免显式拉伸。
  - 成对元素中线布局：序号/图标 + 右侧文字优先通过共用 helper 计算，避免手写近似 `y` 值。

这些护栏属于生成失败条件，命中时应直接报错，而不是继续输出存在明显问题的 PPT。

## 仍依赖人工 QA 的部分

以下问题目前仍主要依赖 PowerPoint 导出预览和人工复查：

- 文字遮挡、裁切、过度换行
- 多行标题导致的局部布局失衡
- 模块之间的视觉碰撞或留白不足
- 图片或信息图内部文字过小
- 低对比、风格不统一、装饰过多
- 引用脚注是否足够具体且适配当前页面

这些检查项由 `verify.js` 产出 QA 清单，最终以 PowerPoint 预览结果为准。

## 规则落地矩阵

| 规则 | 分类 | 落地方式 | 当前状态 |
| --- | --- | --- | --- |
| 来源不得写入信息图内部 | 内容与引用 | Build guard | 已实现 |
| 正文不得侵入页脚区 | 页面生成与版式 | Build guard | 已实现 |
| 页数由资料密度决定，不得硬凑页数 | 页面生成与版式 | Doc only + Verify checklist | 依赖人工 QA |
| 资料过多时必须拆页，不得压缩字号硬塞 | 页面生成与版式 | Doc only + Verify checklist | 依赖人工 QA |
| 图片/信息图必须等比缩放 | 页面生成与版式 | Layout helper + Verify checklist | 部分实现 |
| 装饰容器必须完整承托其所属内容 | 页面生成与版式 | Build guard + Layout helper + Verify checklist | 已实现 |
| 序号/图标与右侧文字共用中心水平线 | 页面生成与版式 | Layout helper + Verify checklist | 已实现 |
| 字号下限 | 页面生成与版式 | Doc only + Verify checklist | 依赖人工 QA |
| 标题/正文/页脚层级 | 页面生成与版式 | Doc only + Verify checklist | 依赖人工 QA |
| 卡片等宽等高等间距 | 页面生成与版式 | Layout helper + Verify checklist | 部分实现 |
| 多行标题触发布局重算 | 页面生成与版式 | Doc only + Verify checklist | 未代码化 |
| 复杂页型优先使用信息图 | 信息图与视觉增强 | Doc only + Verify checklist | 依赖人工 QA |

新增规则时，必须先把它放进这张矩阵，明确它属于哪一类、由谁执行、当前是否已有代码护栏。
