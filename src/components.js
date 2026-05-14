const path = require('node:path');
const { COLORS, FONTS, FONT_SIZE, FOOTER, SAFE, SHAPES, SLIDE } = require('./theme');
const {
  assertBoxContains,
  assertPositiveBox,
  fitContain,
  hasPositiveBox,
  markerTextRow,
  railLayout,
} = require('./layout');
const { renderInfographic, renderSizeForPptBox } = require('./graphics/infographic-renderer');

const INFOGRAPHIC_SOURCE_TEXT_PATTERN = /(对应第[\d.]+条|对应来源|依据第?[\d.]+条|依据.+?条)/;

function innerBox(box, paddingX, yOffset, height, label) {
  const next = {
    x: box.x + paddingX,
    y: box.y + yOffset,
    w: box.w - paddingX * 2,
    h: height,
  };
  if (!hasPositiveBox(next)) return null;
  return assertPositiveBox(next, label);
}

function addTextIfRoom(slide, text, box, options) {
  if (!text || !hasPositiveBox(box)) return false;
  slide.addText(text, { ...box, ...options });
  return true;
}

function assertBoxAboveFooter(box, label) {
  assertPositiveBox(box, label);
  const footerTop = FOOTER.y - 0.1;
  const boxBottom = box.y + box.h;
  if (boxBottom > footerTop) {
    throw new Error(`${label} overlaps footer zone: bottom=${boxBottom.toFixed(2)}, footerTop=${footerTop.toFixed(2)}`);
  }
  return box;
}

function assertContainedInParent(parent, child, label) {
  try {
    return assertBoxContains(parent, child, label);
  } catch (error) {
    throw new Error(`${label} exceeds its container. ${error.message}`);
  }
}

function boxIfContained(parent, child, label) {
  if (!child || !hasPositiveBox(child)) return null;
  try {
    return assertContainedInParent(parent, child, label);
  } catch {
    return null;
  }
}

function assertInfographicSourcePolicy(text, label = 'infographic text') {
  if (!text) return;
  const match = String(text).match(INFOGRAPHIC_SOURCE_TEXT_PATTERN);
  if (match) {
    throw new Error(`${label} contains source-mapping text "${match[0]}". Put source mapping only in footer or reference ledger.`);
  }
}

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
  assertBoxAboveFooter(box, 'card box');
  slide.addShape(SHAPES.roundRect, {
    ...box,
    rectRadius: 0.08,
    fill: { color: options.fill || COLORS.white },
    line: { color: options.line || COLORS.faint, pt: options.linePt ?? 0.7 },
  });

  const rail = options.rail
    ? railLayout(box, {
      side: options.rail.side || 'left',
      railW: options.rail.width ?? 0.16,
      gap: options.rail.gap ?? 0.16,
      paddingX: options.rail.paddingX ?? 0.16,
      paddingY: options.rail.paddingY ?? 0.14,
    })
    : null;

  if (rail) {
    slide.addShape(SHAPES.roundRect, {
      ...rail.railBox,
      rectRadius: Math.min(0.06, rail.railBox.w / 2),
      fill: { color: options.rail.color || options.accent || COLORS.blue },
      line: { color: options.rail.color || options.accent || COLORS.blue, pt: 0 },
    });
  }

  const textContainer = rail ? rail.contentBox : box;

  if (options.kicker) {
    const kickerBox = boxIfContained(
      textContainer,
      innerBox(textContainer, rail ? 0 : 0.18, rail ? 0.02 : 0.16, 0.18, 'card kicker box'),
      'card kicker box',
    );
    addTextIfRoom(slide, options.kicker, kickerBox, {
      fontFace: FONTS.body,
      fontSize: options.kickerSize ?? FONT_SIZE.bodySmall,
      color: options.accent || COLORS.blue,
      bold: true,
      margin: 0,
      fit: 'shrink',
    });
  }

  if (options.title) {
    const titleBox = boxIfContained(
      textContainer,
      innerBox(
        textContainer,
        rail ? 0 : 0.18,
        options.kicker ? (rail ? 0.3 : 0.42) : (rail ? 0.1 : 0.22),
        0.32,
        'card title box',
      ),
      'card title box',
    );
    addTextIfRoom(slide, options.title, titleBox, {
      fontFace: FONTS.head,
      fontSize: options.titleSize ?? FONT_SIZE.cardTitle,
      color: COLORS.text,
      bold: true,
      margin: 0,
      fit: 'shrink',
    });
  }

  if (options.body) {
    const bodyBox = boxIfContained(
      textContainer,
      innerBox(
        textContainer,
        rail ? 0 : 0.18,
        options.kicker ? (rail ? 0.7 : 0.82) : (rail ? 0.5 : 0.62),
        textContainer.h - (options.kicker ? (rail ? 0.78 : 0.98) : (rail ? 0.58 : 0.78)),
        'card body box',
      ),
      'card body box',
    );
    addTextIfRoom(slide, options.body, bodyBox, {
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

function addMarkerTextRow(slide, box, options = {}) {
  assertBoxAboveFooter(box, 'marker text row box');
  const layout = markerTextRow(box, options.layout || {});
  if (options.markerShape !== false) {
    slide.addShape(options.markerShape || SHAPES.ellipse, {
      ...layout.markerBox,
      fill: { color: options.markerFill || options.accent || COLORS.blue },
      line: { color: options.markerLine || options.markerFill || options.accent || COLORS.blue, pt: options.markerLinePt ?? 0 },
    });
  }
  if (options.markerText) {
    slide.addText(String(options.markerText), {
      ...layout.markerBox,
      fontFace: FONTS.head,
      fontSize: options.markerFontSize ?? FONT_SIZE.body,
      bold: true,
      color: options.markerTextColor || COLORS.white,
      margin: 0,
      align: 'center',
      valign: 'mid',
      fit: 'shrink',
    });
  }
  if (options.text) {
    slide.addText(options.text, {
      ...layout.textBox,
      fontFace: options.fontFace || FONTS.body,
      fontSize: options.fontSize ?? FONT_SIZE.body,
      bold: !!options.bold,
      color: options.color || COLORS.text,
      margin: options.margin ?? 0,
      valign: 'mid',
      fit: options.fit || 'shrink',
      breakLine: options.breakLine ?? false,
    });
  }
  return layout;
}

function addStat(slide, box, value, label, options = {}) {
  assertBoxAboveFooter(box, 'stat box');
  slide.addShape(SHAPES.roundRect, {
    ...box,
    rectRadius: 0.08,
    fill: { color: options.fill || COLORS.panel },
    line: { color: options.line || COLORS.faint, pt: 0.6 },
  });
  addTextIfRoom(slide, String(value), innerBox(box, 0.16, 0.2, box.h * 0.45, 'stat value box'), {
    fontFace: FONTS.head,
    fontSize: options.valueSize ?? FONT_SIZE.stat,
    bold: true,
    color: options.color || COLORS.blue,
    margin: 0,
    fit: 'shrink',
  });
  addTextIfRoom(slide, label, innerBox(box, 0.16, box.h * 0.62, box.h * 0.25, 'stat label box'), {
    fontFace: FONTS.body,
    fontSize: options.labelSize ?? FONT_SIZE.bodySmall,
    color: COLORS.muted,
    margin: 0,
    fit: 'shrink',
  });
}

function addNativeImage(slide, imagePath, box, sourceSize) {
  assertBoxAboveFooter(box, 'image box');
  const placement = sourceSize ? fitContain({ w: sourceSize.width, h: sourceSize.height }, box) : box;
  slide.addImage({ path: imagePath, ...placement });
  return placement;
}

async function addInfographic(slide, box, options) {
  assertBoxAboveFooter(box, 'infographic box');
  assertInfographicSourcePolicy(options?.syntax, 'infographic syntax');
  assertInfographicSourcePolicy(JSON.stringify(options?.infographicOptions || {}), 'infographic options');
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
  addMarkerTextRow,
  addNativeImage,
  addPageNumber,
  addReferenceLedgerSlide,
  addSourceFooter,
  addStat,
  addTitle,
  assertBoxAboveFooter,
  assertInfographicSourcePolicy,
};
