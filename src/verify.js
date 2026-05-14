const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function resolvePptx(input) {
  if (input) return path.resolve(input);
  const outputDir = path.resolve('output');
  const files = fs
    .readdirSync(outputDir)
    .filter((name) => name.toLowerCase().endsWith('.pptx'))
    .map((name) => path.join(outputDir, name))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  if (!files.length) throw new Error('No .pptx found in output/.');
  return files[0];
}

function inspectZip(pptxPath) {
  const script = `
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[System.IO.Compression.ZipFile]::OpenRead('${pptxPath.replace(/'/g, "''")}')
try {
  $names=$zip.Entries | ForEach-Object FullName
  $slides=@($names | Where-Object { $_ -match '^ppt/slides/slide\\d+\\.xml$' })
  $media=@($names | Where-Object { $_ -match '^ppt/media/.+' })
  [pscustomobject]@{ Slides=$slides.Count; Media=$media.Count; HasContentTypes=($names -contains '[Content_Types].xml') } | ConvertTo-Json -Compress
} finally { $zip.Dispose() }
`;
  return JSON.parse(execFileSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8' }));
}

function exportWithPowerPoint(pptxPath, previewDir) {
  ensureDir(previewDir);
  const script = `
$ppt='${pptxPath.replace(/'/g, "''")}'
$out='${previewDir.replace(/'/g, "''")}'
$app = New-Object -ComObject PowerPoint.Application
$presentation = $null
try {
  $presentation = $app.Presentations.Open($ppt, $false, $false, $false)
  $presentation.Export($out, 'PNG', 1600, 900)
  $presentation.Slides.Count
} finally {
  if ($presentation -ne $null) { $presentation.Close() }
  $app.Quit()
}
`;
  return Number(execFileSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8' }).trim());
}

function writeLog({ pptxPath, previewDir, zipInfo, slideCount }) {
  ensureDir(path.resolve('workspace', 'logs'));
  const logPath = path.resolve('workspace', 'logs', `verify-${timestamp()}.md`);
  const body = [
    '# PPT 验证记录',
    '',
    `- PPT：\`${pptxPath}\``,
    `- 预览目录：\`${previewDir}\``,
    `- PPTX 结构：slides=${zipInfo.Slides}, media=${zipInfo.Media}, contentTypes=${zipInfo.HasContentTypes}`,
    `- PowerPoint 导出页数：${slideCount}`,
    '',
    '## 生成前应已被代码拦住的项',
    '',
    '- [ ] 信息图内部未出现“对应第X条”“对应来源”“依据××条”等来源映射文字',
    '- [ ] 正文模块、图片、信息图未侵入页脚来源区',
    '- [ ] 线条、形状、布局 box 未出现非正值尺寸',
    '- [ ] 图片/信息图未被显式错误拉伸',
    '- [ ] 装饰性容器完整承托其所属内容，未出现内容超出竖条/色带/背景框视觉归属区',
    '- [ ] 输出文件写入 `output/`，且未覆盖旧版本',
    '',
    '## 仍需 PowerPoint 人工复查的项',
    '',
    '- [ ] 版式对齐、等宽等高、间距一致',
    '- [ ] 序号/图标/左侧标签与右侧文本围绕同一中心水平线对齐',
    '- [ ] 竖条、色带、背景块、边框框体完整承托对应内容',
    '- [ ] 文本无裁切、无贴边、无脚注碰撞',
    '- [ ] 多行标题、多行说明未导致下方元素错位',
    '- [ ] 页数与资料密度匹配：未靠重复表达硬凑页数，信息过多的页面已拆页或改页型',
    '- [ ] 图片/信息图清晰度可接受，图片内文字可读',
    '- [ ] 投影可读性达标：正文 >= 12pt，说明/表格/图表标签 >= 10.5pt，页脚 >= 8pt',
    '- [ ] 视觉增强使用得当，图标风格统一，无装饰过多或无关图片',
    '- [ ] 页脚来源具体到文件名和章节点/页码/条款',
    '- [ ] 如使用 AntV Infographic，已记录 PNG 路径；如未使用，已写明原因',
    '',
  ].join('\n');
  fs.writeFileSync(logPath, body, 'utf8');
  return logPath;
}

function main() {
  const pptxPath = resolvePptx(process.argv[2]);
  const base = path.basename(pptxPath, '.pptx');
  const previewDir = path.resolve('workspace', 'preview', base);
  const zipInfo = inspectZip(pptxPath);
  if (!zipInfo.HasContentTypes || zipInfo.Slides < 1) {
    throw new Error(`Invalid PPTX structure: ${JSON.stringify(zipInfo)}`);
  }
  const slideCount = exportWithPowerPoint(pptxPath, previewDir);
  const logPath = writeLog({ pptxPath, previewDir, zipInfo, slideCount });
  process.stdout.write(
    JSON.stringify(
      {
        pptxPath,
        previewDir,
        previewURL: pathToFileURL(previewDir).href,
        zipInfo,
        slideCount,
        logPath,
      },
      null,
      2,
    ),
  );
}

if (require.main === module) {
  main();
}

module.exports = {
  exportWithPowerPoint,
  inspectZip,
  resolvePptx,
  writeLog,
};
