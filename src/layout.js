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
  assertPositiveBox(box, 'grid box');
  if (!Number.isInteger(columns) || columns < 1 || !Number.isInteger(rows) || rows < 1) {
    throw new Error('grid requires positive integer columns and rows.');
  }
  const cellW = (box.w - gapX * (columns - 1)) / columns;
  const cellH = (box.h - gapY * (rows - 1)) / rows;
  assertPositiveBox({ x: box.x, y: box.y, w: cellW, h: cellH }, 'grid cell');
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
  assertPositiveBox(box, 'inset source box');
  const result = {
    x: box.x + dx,
    y: box.y + dy,
    w: box.w - dx * 2,
    h: box.h - dy * 2,
  };
  return assertPositiveBox(result, 'inset box');
}

function below(box, h, gap = 0.15) {
  assertPositiveBox(box, 'below source box');
  return assertPositiveBox({
    x: box.x,
    y: box.y + box.h + gap,
    w: box.w,
    h,
  }, 'below box');
}

function fitContain(source, target) {
  assertPositiveSize(source, 'contain source size');
  assertPositiveBox(target, 'contain target box');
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

function assertPositiveSize(size, label = 'size') {
  if (
    !size ||
    !Number.isFinite(size.w) ||
    !Number.isFinite(size.h) ||
    size.w <= 0 ||
    size.h <= 0
  ) {
    throw new Error(`${label} must have positive finite w/h: ${JSON.stringify(size)}`);
  }
  return size;
}

function assertPositiveBox(box, label = 'box') {
  if (
    !box ||
    !Number.isFinite(box.x) ||
    !Number.isFinite(box.y) ||
    !Number.isFinite(box.w) ||
    !Number.isFinite(box.h) ||
    box.w <= 0 ||
    box.h <= 0
  ) {
    throw new Error(`${label} must have finite x/y and positive w/h: ${JSON.stringify(box)}`);
  }
  return box;
}

function hasPositiveBox(box) {
  try {
    assertPositiveBox(box);
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  assertPositiveBox,
  assertPositiveSize,
  below,
  columns,
  contentBox,
  fitContain,
  grid,
  hasPositiveBox,
  inset,
  rows,
};
