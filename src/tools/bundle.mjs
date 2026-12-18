// Bundles all ES modules, JSON data and CSS into ONE self-contained dist/index.html.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadData } from './data-node.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const IMPORT_RE = /^import\s*\{([^}]*)\}\s*from\s*['"](.+?)['"];?\s*$/;
const EXPORT_RE = /^export\s+(?:async\s+)?(function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/;

const mods = new Map();
const order = [];
function load(rel) {
  rel = normalize(rel).replace(/\\/g, '/');
  if (mods.has(rel)) return;
  const src = readFileSync(join(root, rel), 'utf8');
  const deps = [], exports = [], out = [];
  for (const line of src.split('\n')) {
    const im = line.match(IMPORT_RE);
    if (im) {
      const dep = normalize(join(dirname(rel), im[2])).replace(/\\/g, '/');
      deps.push(dep);
      const names = im[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.replace(/\s+as\s+/, ': '));
      out.push(`const { ${names.join(', ')} } = __m[${JSON.stringify(dep)}];`);
      continue;
    }
    if (/^\s*import\s/.test(line)) throw new Error(`Unsupported import in ${rel}: ${line}`);
    const ex = line.match(EXPORT_RE);
    if (ex) { exports.push(ex[2]); out.push(line.replace(/^export\s+/, '')); continue; }
    if (/^export\s/.test(line)) throw new Error(`Unsupported export in ${rel}: ${line}`);
    if (/^\s*\/\/[^\n]*$/.test(line)) continue; // drop comment-only lines
    out.push(line);
  }
  mods.set(rel, { deps, exports, code: out.join('\n') });
  for (const d of deps) load(d);
  order.push(rel);
}
load('main.js');

let js = 'const __m = Object.create(null);\n';
for (const rel of order) {
  const m = mods.get(rel);
  js += `// ---- ${rel}\n__m[${JSON.stringify(rel)}] = (() => {\n${m.code}\nreturn { ${m.exports.join(', ')} };\n})();\n`;
}
js = js.replace(/<\/script/gi, '<\\/script');
const data = JSON.stringify(loadData()).replace(/<\/script/gi, '<\\/script');
const css = readFileSync(join(root, 'css/style.css'), 'utf8');
let html = readFileSync(join(root, 'index.html'), 'utf8');
html = html.replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${css}</style>`);
// Gemeinsame peppigminze-Leiste ebenfalls inline, damit die Single-File-Version ohne externe Dateien auskommt
const kit = readFileSync(join(root, 'pm-kit.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
html = html.replace('<script src="pm-kit.js"></script>', () => `<script>\n${kit}</script>`);
html = html.replace('<script type="module" src="main.js"></script>', () => `<script>window.__GAME_DATA__ = ${data};</script>\n<script type="module">\n${js}</script>`);
// Konto und Online-Bestenliste bleiben eigene Dateien (pm-cloud.js wird byte-gleich geprüft); die Root-index.html lädt sie aus src/
html = html.replace('<script src="pm-cloud.js"></script>', '<script src="src/pm-cloud.js"></script>').replace('<script src="pm-board.js"></script>', '<script src="src/pm-board.js"></script>');
if (html.includes('src="main.js"') || html.includes('href="css/') || html.includes('src="pm-kit.js"')) throw new Error('bundle replacement failed');
// Nur in der Root-Version (GitHub Pages): Open Graph, Manifest, Icons und Service Worker
const ROOT_HEAD = `<meta property="og:type" content="website">
<meta property="og:site_name" content="peppigminze">
<meta property="og:locale" content="de_CH">
<meta property="og:title" content="Lampenfieber">
<meta property="og:description" content="Lampenfieber: ein Schattentheater in fünf Akten.">
<meta property="og:url" content="https://peppigminze.github.io/lampenfieber/">
<meta property="og:image" content="https://peppigminze.github.io/lampenfieber/icons/icon-512.png">
<meta name="twitter:card" content="summary">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/icon-192.png">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Lampenfieber">`;
const ROOT_SW = `<script>if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); });</script>`;
html = html.replace('</title>\n', () => `</title>\n${ROOT_HEAD}\n`).replace('</body>', () => `${ROOT_SW}\n</body>`);
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/index.html'), html);
console.log(`dist/index.html: ${(html.length / 1024).toFixed(1)} KB, ${order.length} modules: ${order.map((r) => relative('.', r)).join(', ')}`);
