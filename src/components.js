const path = require('node:path');
const { COLORS, FONTS, FONT_SIZE, FOOTER, SAFE, SHAPES, SLIDE } = require('./theme');
const { assertPositiveBox, fitContain } = require('./layout');
const { renderInfographic, renderSizeForPptBox } = require('./graphics/infographic-renderer');

function addTitle(slide, title, subtitle) {
  slide.addText(title, {
    x: SAFE.left,
    y: 0.34,
    w: 9.2,
    h: 0.42,
    fontFace: FONTS.head,
    fontSize: FONT_SIZE.title,
    bold: true,
    color: COLORS.ink,
    margin: 0,
    breakLine: false,
    fit: 'shrink',
  });

  if (subtitle) {
    slide.addText(subtitle, {
      x: SAFE.left,
      y: 0.82,
      w: 11.8,
      h: 0.25,
      fontFace: FONTS.body,
      fontSize: FONT_SIZE.subtitle,
      color: COLORS.muted,
      margin: 0,
      fit: 'shrink',
    });
  }
}

function addSourceFooter(slide, sourceText, options = {}) {
  if (!sourceText) return;
  slide.addShape(SHAPES.line, {
    x: SAFE.left,
    y: FOOTER.y - 0.08,
    w: SLIDE.width - SAFE.left - SAFE.right,
    h: 0,
    line: { color: COLORS.faint, pt: 0.6 },
  });
  slide.addText(sourceText, {
    x: SAFE.left,
    y: options.y ?? FOOTER.y,
    w: SLIDE.width - SAFE.left - SAFE.right,
    h: FOOTER.h,
    fontFace: FONTS.body,
    fontSize: options.fontSize ?? FONT_SIZE.footer,
    color: COLORS.muted,
    margin: 0,
    fit: 'shrink',
  });
}

function addPageNumber(slide, page, total) {
  slide.addText(`${page}/${total}`, {
    x: 12.25,
    y: FOOTER.y,
    w: 0.5,
    h: 0.18,
    fontFace: FONTS.body,
    fontSize: FONT_SIZE.pageNumber,
    color: COLORS.muted,
    margin: 0,
    align: 'right',
  });
}

function addCard(slide, box, options = {}) {
  assertPositiveBox(box, 'card box');
  slide.addShape(SHAPES.roundRect, {
    ...box,
    rectRadius: 0.08,
    fill: { color: options.fill || COLORS.white },
    line: { color: options.line || COLORS.faint, pt: options.linePt ?? 0.7 },
  });

  if (options.kicker) {
    slide.addText(options.kicker, {
      x: box.x + 0.18,
      y: box.y + 0.16,
      w: box.w - 0.36,
      h: 0.18,
      fontFace: FONTS.body,
      fontSize: options.kickerSize ?? FONT_SIZE.bodySmall,
      color: options.accent || COLORS.blue,
      bold: true,
      margin: 0,
      fit: 'shrink',
    });
  }

  if (options.title) {
    slide.addText(options.title, {
      x: box.x + 0.18,
      y: box.y + (options.kicker ? 0.42 : 0.22),
      w: box.w - 0.36,
      h: 0.32,
      fontFace: FONTS.head,
      fontSize: options.titleSize ?? FONT_SIZE.cardTitle,
      color: COLORS.text,
      bold: true,
      margin: 0,
      fit: 'shrink',
    });
  }

  if (options.body) {
    slide.addText(options.body, {
      x: box.x + 0.18,
      y: box.y + (options.kicker ? 0.82 : 0.62),
      w: box.w - 0.36,
      h: box.h - (options.kicker ? 0.98 : 0.78),
      fontFace: FONTS.body,
      fontSize: options.bodySize ?? FONT_SIZE.bodySmall,
      color: COLORS.muted,
      breakLine: false,
      margin: 0.02,
      fit: 'shrink',
      valign: 'mid',
    });
  }
}

function addStat(slide, box, value, label, options = {}) {
  assertPositiveBox(box, 'stat box');
  slide.addShape(SHAPES.roundRect, {
    ...box,
    rectRadius: 0.08,
    fill: { color: options.fill || COLORS.panel },
    line: { color: options.line || COLORS.faint, pt: 0.6 },
  });
  slide.addText(String(value), {
    x: box.x + 0.16,
    y: box.y + 0.2,
    w: box.w - 0.32,
    h: box.h * 0.45,
    fontFace: FONTS.head,
    fontSize: options.valueSize ?? FONT_SIZE.stat,
    bold: true,
    color: options.color || COLORS.blue,
    margin: 0,
    fit: 'shrink',
  });
  slide.addText(label, {
    x: box.x + 0.16,
    y: box.y + box.h * 0.62,
    w: box.w - 0.32,
    h: box.h * 0.25,
    fontFace: FONTS.body,
    fontSize: options.labelSize ?? FONT_SIZE.bodySmall,
    color: COLORS.muted,
    margin: 0,
    fit: 'shrink',
  });
}

function addNativeImage(slide, imagePath, box, sourceSize) {
  assertPositiveBox(box, 'image box');
  const placement = sourceSize ? fitContain({ w: sourceSize.width, h: sourceSize.height }, box) : box;
  slide.addImage({ path: imagePath, ...placement });
  return placement;
}

async function addInfographic(slide, box, options) {
  assertPositiveBox(box, 'infographic box');
  const size = renderSizeForPptBox(box, options?.pxPerInch || 160);
  const outputPath = options.outputPath || path.join(
    'workspace',
    'preview',
    'graphics',
    options.outputBaseName || 'current',
    `${options.name || 'infographic'}.png`,
  );
  const result = await renderInfographic({
    width: size.width,
    height: size.height,
    dpr: options.dpr || 2,
    format: 'png',
    outputPath,
    syntax: options.syntax,
    infographicOptions: options.infographicOptions,
  });
  slide.addImage({ path: result.outputPath, ...box });
  return result;
}

function addReferenceLedgerSlide(pptx, entries) {
  const slide = pptx.addSlide();
  addTitle(slide, '来源清单', '页脚放短引用，本页记录完整来源和对应页码。');
  const rows = entries && entries.length ? entries : [{ slide: '-', source: '本示例无外部资料。', detail: '-' }];
  const text = rows
    .map((item) => `P${item.slide}｜${item.source}${item.detail ? `｜${item.detail}` : ''}`)
    .join('\n');
  slide.addText(text, {
    x: SAFE.left,
    y: 1.15,
    w: SLIDE.width - SAFE.left - SAFE.right,
    h: 5.55,
    fontFace: FONTS.body,
    fontSize: FONT_SIZE.ledger,
    color: COLORS.text,
    margin: 0.03,
    breakLine: false,
    fit: 'shrink',
  });
  addSourceFooter(slide, '来源：本页为引用台账，供核对使用。');
  return slide;
}

module.exports = {
  addCard,
  addInfographic,
  addNativeImage,
  addPageNumber,
  addReferenceLedgerSlide,
  addSourceFooter,
  addStat,
  addTitle,
};
