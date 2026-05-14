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

function assertBoxContains(container, child, label = 'child box', tolerance = 0.01) {
  assertPositiveBox(container, 'container box');
  assertPositiveBox(child, label);
  if (
    child.x < container.x - tolerance ||
    child.y < container.y - tolerance ||
    child.x + child.w > container.x + container.w + tolerance ||
    child.y + child.h > container.y + container.h + tolerance
  ) {
    throw new Error(
      `${label} must stay within container box: container=${JSON.stringify(container)} child=${JSON.stringify(child)}`,
    );
  }
  return child;
}

function placeBoxWithin(container, size, options = {}) {
  assertPositiveBox(container, 'placement container');
  assertPositiveSize(size, options.label || 'placement size');
  const alignX = options.alignX || 'left';
  const alignY = options.alignY || 'top';
  let x = container.x;
  let y = container.y;

  if (alignX === 'center') {
    x += (container.w - size.w) / 2;
  } else if (alignX === 'right') {
    x += container.w - size.w;
  } else if (alignX !== 'left') {
    throw new Error(`Unsupported alignX value: ${alignX}`);
  }

  if (alignY === 'mid') {
    y += (container.h - size.h) / 2;
  } else if (alignY === 'bottom') {
    y += container.h - size.h;
  } else if (alignY !== 'top') {
    throw new Error(`Unsupported alignY value: ${alignY}`);
  }

  const placed = {
    x: x + (options.offsetX || 0),
    y: y + (options.offsetY || 0),
    w: size.w,
    h: size.h,
  };
  return assertBoxContains(container, placed, options.label || 'placed box');
}

function railLayout(box, options = {}) {
  assertPositiveBox(box, 'rail layout box');
  const side = options.side || 'left';
  const railW = options.railW ?? 0.2;
  const gap = options.gap ?? 0.16;
  const paddingX = options.paddingX ?? 0.16;
  const paddingY = options.paddingY ?? 0.14;
  if (railW <= 0 || gap < 0 || paddingX < 0 || paddingY < 0) {
    throw new Error(`railLayout requires positive rail width and non-negative spacing: ${JSON.stringify(options)}`);
  }

  const railBox = {
    x: side === 'right' ? box.x + box.w - railW : box.x,
    y: box.y,
    w: railW,
    h: box.h,
  };
  assertBoxContains(box, railBox, 'rail box');

  const contentFrame = {
    x: side === 'right' ? box.x : box.x + railW + gap,
    y: box.y,
    w: box.w - railW - gap,
    h: box.h,
  };
  assertBoxContains(box, contentFrame, 'rail content frame');

  const contentBox = inset(contentFrame, paddingX, paddingY);
  assertBoxContains(contentFrame, contentBox, 'rail content box');

  return { railBox, contentFrame, contentBox };
}

function markerTextRow(box, options = {}) {
  assertPositiveBox(box, 'marker text row box');
  const gap = options.gap ?? 0.16;
  const markerColumnW = options.markerColumnW ?? Math.min(0.75, Math.max(0.42, box.w * 0.18));
  const markerSize = options.markerSize ?? Math.min(box.h * 0.72, markerColumnW * 0.9);
  const textW = box.w - markerColumnW - gap;
  if (textW <= 0) {
    throw new Error(`markerTextRow leaves no room for text: ${JSON.stringify({ box, options })}`);
  }

  const markerColumn = {
    x: box.x,
    y: box.y,
    w: markerColumnW,
    h: box.h,
  };
  const markerBox = placeBoxWithin(markerColumn, { w: markerSize, h: markerSize }, {
    alignX: 'center',
    alignY: 'mid',
    label: 'marker box',
  });

  const textColumn = {
    x: box.x + markerColumnW + gap,
    y: box.y,
    w: textW,
    h: box.h,
  };
  const textHeight = options.textHeight ?? Math.min(box.h, Math.max(markerSize, box.h * 0.72));
  const textBox = placeBoxWithin(textColumn, { w: textColumn.w, h: textHeight }, {
    alignX: 'left',
    alignY: 'mid',
    label: 'marker text box',
  });

  return {
    markerColumn,
    markerBox,
    textColumn,
    textBox,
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
  assertBoxContains,
  assertPositiveBox,
  assertPositiveSize,
  below,
  columns,
  contentBox,
  fitContain,
  grid,
  hasPositiveBox,
  inset,
  markerTextRow,
  placeBoxWithin,
  railLayout,
  rows,
};
