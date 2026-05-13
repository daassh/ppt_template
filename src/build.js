const path = require('node:path');
const pptxgen = require('pptxgenjs');
const { columns, contentBox, grid } = require('./layout');
const { COLORS, SAFE, applyPresentationTheme } = require('./theme');
const {
  addCard,
  addInfographic,
  addPageNumber,
  addReferenceLedgerSlide,
  addSourceFooter,
  addStat,
  addTitle,
} = require('./components');

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function outputBaseName() {
  return `template_demo_${timestamp()}`;
}

async function build() {
  const baseName = outputBaseName();
  const pptx = applyPresentationTheme(new pptxgen());
  const references = [
    {
      slide: 1,
      source: 'README.md',
      detail: '模板使用说明',
    },
    {
      slide: 2,
      source: 'AGENTS.md',
      detail: '第7-10节：信息图、版式与 QA 规则',
    },
  ];

  const cover = pptx.addSlide();
  cover.background = { color: 'F8FAFC' };
  addTitle(cover, 'PPT AI 模板自检示例', '用于验证主题、组件、信息图、页脚来源和版式规则是否可运行。');
  const statBoxes = columns({ x: SAFE.left, y: 1.55, w: 7.8, h: 1.35 }, 3, 0.25);
  addStat(cover, statBoxes[0], '01', '统一主题与坐标');
  addStat(cover, statBoxes[1], '02', '组件化页脚和卡片', { color: COLORS.teal });
  addStat(cover, statBoxes[2], '03', '内置信息图渲染', { color: COLORS.orange });
  const cardBoxes = grid({ x: SAFE.left, y: 3.35, w: 11.9, h: 2.2 }, 3, 1, 0.28, 0);
  addCard(cover, cardBoxes[0], {
    kicker: 'Layout',
    title: '先算坐标',
    body: '列、行、卡片和安全区用公式计算，减少手写坐标导致的错位。',
  });
  addCard(cover, cardBoxes[1], {
    kicker: 'Source',
    title: '页脚可追溯',
    body: '页脚写短来源，引用台账记录文件名、章节点、页码和对应页码。',
    accent: COLORS.teal,
  });
  addCard(cover, cardBoxes[2], {
    kicker: 'QA',
    title: '导出后复查',
    body: '生成后必须用 PowerPoint 导出预览，检查对齐、溢出、来源和信息图。',
    accent: COLORS.orange,
  });
  addSourceFooter(cover, '来源：README.md，模板使用说明');

  const infoSlide = pptx.addSlide();
  infoSlide.background = { color: 'F8FAFC' };
  addTitle(infoSlide, '内置信息图链路', '示例页使用 AntV Infographic 渲染 PNG，再由 PptxGenJS 插入同一比例区域。');
  const infoBox = { x: 0.7, y: 1.25, w: 11.95, h: 4.85 };
  try {
    const graphic = await addInfographic(infoSlide, infoBox, {
      outputBaseName: baseName,
      name: 'workflow',
      syntax: `infographic sequence-steps-simple
data
  title 生成流程
  sequences
    - label 读取资料
      desc resources 中的原始文件
    - label 设计结构
      desc 提炼章节和页型
    - label 渲染信息图
      desc AntV 输出 PNG
    - label 组合 PPT
      desc PptxGenJS 生成页面
    - label 预览 QA
      desc PowerPoint 导出检查`,
    });
    references.push({
      slide: 2,
      source: 'AGENTS.md',
      detail: `第9节：AntV Infographic 使用流程；信息图：${graphic.outputPath}`,
    });
  } catch (error) {
    addCard(infoSlide, infoBox, {
      kicker: 'Infographic skipped',
      title: '信息图渲染未完成',
      body: `原因：${error.message}`,
      accent: COLORS.red,
    });
    references.push({
      slide: 2,
      source: 'AGENTS.md',
      detail: `第9节：AntV Infographic 使用流程；本页渲染失败：${error.message}`,
    });
  }
  addSourceFooter(infoSlide, '来源：AGENTS.md，第9节 AntV Infographic 使用流程');

  addReferenceLedgerSlide(pptx, references);

  const total = pptx._slides.length;
  pptx._slides.forEach((slide, index) => addPageNumber(slide, index + 1, total));

  const out = path.join('output', `${baseName}.pptx`);
  await pptx.writeFile({ fileName: out });
  process.stdout.write(`${out}\n`);
}

if (require.main === module) {
  build().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exit(1);
  });
}

module.exports = { build };
