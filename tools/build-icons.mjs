#!/usr/bin/env node
/**
 * 图标构建
 *   node tools/build-icons.mjs
 *
 * 产物：
 *   icons/svg/<name>.svg    单文件，可内联可作 <img>（作 img 时颜色不可控）
 *   icons/sprite.svg        独立精灵图，供其它页面引用
 *   icons/manifest.json     上一轮产物名单，用于安全清理
 *   index.html              把精灵图与图标网格注入标记之间（站点只有一个页面）
 */
import { mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { groups, icons } from '../icons/src/catalog.mjs';
import { SIZE, STROKE } from '../icons/src/grid.mjs';
import { validate } from '../icons/src/validate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'icons');
const INDEX = join(ROOT, 'index.html');

function svgBody(icon, indent = '') {
  return icon.draw().join('\n' + indent);
}

function standalone(icon) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" fill="none"
  stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">
  ${svgBody(icon)}
</svg>
`;
}

function symbol(icon) {
  /* 呈现属性必须写在 symbol 上：<use> 实例化时只继承使用处的属性，
     外层 sprite svg 上的 stroke/fill 传不进来，否则会渲染成实心黑块。 */
  return `  <symbol id="i-${icon.name}" viewBox="0 0 ${SIZE} ${SIZE}" fill="none"
          stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">
    ${svgBody(icon, '    ')}
  </symbol>`;
}

function spriteBlock() {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" fill="none" stroke="currentColor" stroke-width="' + STROKE + '" stroke-linecap="round" stroke-linejoin="round">\n' +
    icons.map(symbol).join('\n') + '\n</svg>';
}

function gridBlock() {
  return groups.map((g) => {
    const cells = g.icons.map((icon) =>
      '        <div class="icon-cell" data-name="' + icon.name + '" data-cn="' + icon.cn + '">\n' +
      '          <svg viewBox="0 0 ' + SIZE + ' ' + SIZE + '" aria-hidden="true"><use href="#i-' + icon.name + '"/></svg>\n' +
      '          <span class="icon-name">' + icon.name + '</span>\n' +
      '          <span class="icon-cn">' + icon.cn + '</span>\n' +
      '        </div>').join('\n');
    return '      <section class="icon-group" id="ig-' + g.slug + '">\n' +
      '        <h3>' + g.name + '<span>' + g.icons.length + '</span></h3>\n' +
      '        <div class="icon-grid">\n' + cells + '\n        </div>\n' +
      '      </section>';
  }).join('\n');
}

function inject(html, start, end, payload) {
  const a = html.indexOf(start);
  const b = html.indexOf(end);
  if (a < 0 || b < 0 || b < a) throw new Error('index.html 里找不到注入标记：' + start);
  return html.slice(0, a + start.length) + '\n' + payload + '\n' + html.slice(b);
}

const errors = validate(icons);
if (errors.length) {
  console.error('图标校验失败，未写入任何文件：');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

let existing = [];
try {
  existing = await readdir(join(OUT, 'svg'));
} catch {
  existing = [];
}
const foreign = existing.filter((f) => !f.endsWith('.svg'));
if (foreign.length) {
  console.error('icons/svg 里有非 SVG 文件，已中止：' + foreign.join(', '));
  process.exit(1);
}

/* 只删上一轮登记过的产物；清单之外的旧文件当别人的，只报告不删除。
   没有 git 兜底，误删就找不回来。 */
const MANIFEST = join(OUT, 'manifest.json');
const expected = new Set(icons.map((icon) => icon.name + '.svg'));
let previous = null;
try {
  previous = JSON.parse(await readFile(MANIFEST, 'utf8'));
} catch {
  previous = null;
}

/* 同名但不是本脚本产的：宁可不构建，也不覆盖 */
const collisions = Array.isArray(previous)
  ? [...expected].filter((f) => existing.includes(f) && !previous.includes(f))
  : [];
if (collisions.length) {
  console.error('这些文件与本次产物同名，但不在上一轮清单里，已中止：' + collisions.join(', '));
  process.exit(1);
}

if (Array.isArray(previous)) {
  const stale = previous.filter((f) => !expected.has(f) && existing.includes(f));
  for (const f of stale) await rm(join(OUT, 'svg', f), { force: true });
  if (stale.length) console.log('stale removed: ' + stale.join(', '));
} else {
  const unknown = existing.filter((f) => f.endsWith('.svg') && !expected.has(f));
  if (unknown.length) console.log('no manifest, left alone: ' + unknown.join(', '));
}

await mkdir(join(OUT, 'svg'), { recursive: true });
for (const icon of icons) {
  await writeFile(join(OUT, 'svg', icon.name + '.svg'), standalone(icon), 'utf8');
}

await writeFile(join(OUT, 'sprite.svg'), spriteBlock() + '\n', 'utf8');

let html = await readFile(INDEX, 'utf8');
html = inject(html, '<!-- icons:grid:start -->', '<!-- icons:grid:end -->', gridBlock());
html = inject(html, '<!-- icons:sprite:start -->', '<!-- icons:sprite:end -->', spriteBlock());
await writeFile(INDEX, html, 'utf8');

let running = 0;
for (const g of groups) {
  running += g.icons.length;
  console.log(g.slug.padEnd(10) + String(g.icons.length).padStart(3) + ' / 累计 ' + running);
}
await writeFile(MANIFEST, JSON.stringify([...expected].sort(), null, 2) + '\n', 'utf8');
console.log('icons: ' + icons.length);
console.log('injected into index.html');
