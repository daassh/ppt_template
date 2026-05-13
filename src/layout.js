const { SAFE, SLIDE } = require('./theme');

function contentBox(overrides = {}) {
  const left = overrides.left ?? SAFE.left;
  const top = overrides.top ?? SAFE.top;
  const right = overrides.right ?? SAFE.right;
  const bottom = overrides.bottom ?? SAFE.bottom;
  return {
    x: left,
    y: top,
    w: SLIDE.width - left - right,
    h: SLIDE.height - top - bottom,
  };
}

function grid(box, columns, rows, gapX = 0.25, gapY = 0.25) {
  const cellW = (box.w - gapX * (columns - 1)) / columns;
  const cellH = (box.h - gapY * (rows - 1)) / rows;
  const cells = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      cells.push({
        x: box.x + col * (cellW + gapX),
        y: box.y + row * (cellH + gapY),
        w: cellW,
        h: cellH,
      });
    }
  }
  return cells;
}

function columns(box, count, gap = 0.3) {
  return grid(box, count, 1, gap, 0);
}

function rows(box, count, gap = 0.25) {
  return grid(box, 1, count, 0, gap);
}

function inset(box, dx = 0.1, dy = dx) {
  return {
    x: box.x + dx,
    y: box.y + dy,
    w: box.w - dx * 2,
    h: box.h - dy * 2,
  };
}

function below(box, h, gap = 0.15) {
  return {
    x: box.x,
    y: box.y + box.h + gap,
    w: box.w,
    h,
  };
}

function fitContain(source, target) {
  const sourceRatio = source.w / source.h;
  const targetRatio = target.w / target.h;
  let w = target.w;
  let h = target.h;
  if (sourceRatio > targetRatio) {
    h = w / sourceRatio;
  } else {
    w = h * sourceRatio;
  }
  return {
    x: target.x + (target.w - w) / 2,
    y: target.y + (target.h - h) / 2,
    w,
    h,
  };
}

function assertPositiveBox(box, label = 'box') {
  if (!box || box.w <= 0 || box.h <= 0) {
    throw new Error(`${label} must have positive w and h.`);
  }
  return box;
}

module.exports = {
  assertPositiveBox,
  below,
  columns,
  contentBox,
  fitContain,
  grid,
  inset,
  rows,
};
