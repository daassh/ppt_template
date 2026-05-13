const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_OUTPUT_DIR = path.join(PROJECT_ROOT, 'workspace', 'preview', 'graphics');
const INFOGRAPHIC_DIST_DIR = path.join(PROJECT_ROOT, 'node_modules', '@antv', 'infographic', 'dist');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function firstExisting(paths) {
  return paths.find((candidate) => candidate && fs.existsSync(candidate));
}

function locateInfographicBundle() {
  return firstExisting([
    path.join(INFOGRAPHIC_DIST_DIR, 'infographic.umd.min.js'),
    path.join(INFOGRAPHIC_DIST_DIR, 'infographic.min.js'),
  ]);
}

function locateBrowserExecutable() {
  const envPath = firstExisting([
    process.env.PPT_TEMPLATE_BROWSER,
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    process.env.BROWSER_PATH,
  ]);

  if (envPath) return envPath;

  const candidates = [
    path.join(process.env.ProgramFiles || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.ProgramFiles || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ];

  return firstExisting(candidates);
}

function decodeDataURL(dataURL) {
  if (typeof dataURL === 'string' && dataURL.trimStart().startsWith('<svg')) {
    return { mime: 'image/svg+xml', buffer: Buffer.from(dataURL, 'utf8') };
  }

  const match = dataURL.match(/^data:([^,]+),(.*)$/s);
  if (!match) {
    const preview = typeof dataURL === 'string' ? dataURL.slice(0, 120) : String(dataURL);
    throw new Error(`AntV Infographic returned an invalid data URL. Preview: ${preview}`);
  }

  const [, meta, payload] = match;
  const [mime] = meta.split(';');
  const isBase64 = meta.toLowerCase().split(';').includes('base64');
  const buffer = isBase64
    ? Buffer.from(payload, 'base64')
    : Buffer.from(decodeURIComponent(payload), 'utf8');

  return { mime, buffer };
}

function renderSizeForPptBox(box, pxPerInch = 160) {
  if (!box || typeof box.w !== 'number' || typeof box.h !== 'number') {
    throw new Error('renderSizeForPptBox requires a PPT box with numeric w and h in inches.');
  }

  return {
    width: Math.round(box.w * pxPerInch),
    height: Math.round(box.h * pxPerInch),
  };
}

function containImageInBox(imageSize, box) {
  if (!imageSize || !box || !imageSize.width || !imageSize.height || !box.w || !box.h) {
    throw new Error('containImageInBox requires imageSize { width, height } and box { x, y, w, h }.');
  }

  const imageRatio = imageSize.width / imageSize.height;
  const boxRatio = box.w / box.h;
  let w = box.w;
  let h = box.h;

  if (imageRatio > boxRatio) {
    h = w / imageRatio;
  } else {
    w = h * imageRatio;
  }

  return {
    x: box.x + (box.w - w) / 2,
    y: box.y + (box.h - h) / 2,
    w,
    h,
  };
}

async function renderInfographic(options) {
  const {
    syntax,
    infographicOptions,
    width = 1280,
    height = 720,
    format = 'png',
    dpr = 2,
    removeBackground = false,
    outputPath,
  } = options || {};

  if (!syntax && !infographicOptions) {
    throw new Error('renderInfographic requires either "syntax" or "infographicOptions".');
  }

  const infographicBundle = locateInfographicBundle();
  if (!infographicBundle) {
    throw new Error('Missing @antv/infographic UMD bundle. Run "pnpm install" before rendering infographics.');
  }

  const browserExecutable = locateBrowserExecutable();
  if (!browserExecutable) {
    throw new Error(
      'Cannot find Microsoft Edge or Chrome. Install Edge/Chrome, or set PPT_TEMPLATE_BROWSER to a Chromium-compatible executable.',
    );
  }

  const normalizedFormat = format.toLowerCase();
  if (!['png', 'svg'].includes(normalizedFormat)) {
    throw new Error('format must be "png" or "svg".');
  }

  const outDir = outputPath ? path.dirname(outputPath) : DEFAULT_OUTPUT_DIR;
  ensureDir(outDir);
  const finalOutputPath =
    outputPath || path.join(outDir, `infographic_${timestamp()}.${normalizedFormat}`);

  const browser = await chromium.launch({
    executablePath: browserExecutable,
    headless: true,
  });

  try {
    const page = await browser.newPage({
      viewport: { width: Math.ceil(width), height: Math.ceil(height) },
      deviceScaleFactor: dpr,
    });

    await page.setContent(
      `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    html, body, #container {
      width: ${width}px;
      height: ${height}px;
      margin: 0;
      overflow: hidden;
      font-family: "Microsoft YaHei", "Segoe UI", Arial, sans-serif;
      background: transparent;
    }
    #container > svg {
      max-width: 100%;
      max-height: 100%;
    }
  </style>
</head>
<body>
  <div id="container"></div>
</body>
</html>`,
      { waitUntil: 'domcontentloaded' },
    );
    await page.addScriptTag({ path: infographicBundle });

    const dataURL = await page.evaluate(
      async ({ syntaxText, rawOptions, renderWidth, renderHeight, exportFormat, exportDpr, exportRemoveBackground }) => {
        const api = globalThis.AntVInfographic;
        if (!api || !api.Infographic) {
          throw new Error('AntV Infographic browser bundle did not expose AntVInfographic.Infographic.');
        }

        const baseOptions = {
          ...(rawOptions || {}),
          container: '#container',
          width: renderWidth,
          height: renderHeight,
          editable: false,
        };
        const infographic = new api.Infographic(baseOptions);
        if (syntaxText) {
          infographic.render(syntaxText);
        } else {
          infographic.render(baseOptions);
        }
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return infographic.toDataURL({
          type: exportFormat,
          dpr: exportDpr,
          removeBackground: exportRemoveBackground,
        });
      },
      {
        syntaxText: syntax,
        rawOptions: infographicOptions,
        renderWidth: width,
        renderHeight: height,
        exportFormat: normalizedFormat,
        exportDpr: dpr,
        exportRemoveBackground: removeBackground,
      },
    );

    let mime;
    if (normalizedFormat === 'png') {
      await page.locator('#container').screenshot({
        path: finalOutputPath,
        omitBackground: removeBackground,
      });
      mime = 'image/png';
    } else {
      const decoded = decodeDataURL(dataURL);
      mime = decoded.mime;
      fs.writeFileSync(finalOutputPath, decoded.buffer);
    }

    const stats = fs.statSync(finalOutputPath);
    if (stats.size < 1024) {
      throw new Error(`Rendered infographic is suspiciously small: ${finalOutputPath}`);
    }

    return {
      outputPath: finalOutputPath,
      format: normalizedFormat,
      mime,
      width,
      height,
      dpr,
      browserExecutable,
    };
  } finally {
    await browser.close();
  }
}

function readJSON(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!key.startsWith('--')) continue;
    if (value && !value.startsWith('--')) {
      args[key.slice(2)] = value;
      i += 1;
    } else {
      args[key.slice(2)] = true;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.config) {
    throw new Error('Usage: node src/graphics/infographic-renderer.js --config path/to/config.json [--out image.png] [--format png|svg]');
  }

  const config = readJSON(path.resolve(args.config));
  const result = await renderInfographic({
    ...config,
    outputPath: args.out ? path.resolve(args.out) : config.outputPath,
    format: args.format || config.format,
    width: args.width ? Number(args.width) : config.width,
    height: args.height ? Number(args.height) : config.height,
  });

  process.stdout.write(
    JSON.stringify(
      {
        ...result,
        outputURL: pathToFileURL(result.outputPath).href,
      },
      null,
      2,
    ),
  );
}

if (require.main === module) {
  main().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exit(1);
  });
}

module.exports = {
  DEFAULT_OUTPUT_DIR,
  locateBrowserExecutable,
  locateInfographicBundle,
  containImageInBox,
  renderInfographic,
  renderSizeForPptBox,
};
