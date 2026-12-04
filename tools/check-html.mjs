#!/usr/bin/env node
/* 页面自检：id 唯一、图标引用完整、站内锚点可达。
   构建产物的幂等性由 CI 里的两次构建比对负责，这里只看静态断言。 */
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const problems = [];
const warnings = [];

/* 1. id 必须唯一 */
const ids = new Map();
for (const m of html.matchAll(/\sid="([^"]+)"/g)) {
  ids.set(m[1], (ids.get(m[1]) || 0) + 1);
}
for (const [id, n] of ids) {
  if (n > 1) problems.push('id 重复 ' + n + ' 次：' + id);
}

/* 2. symbol 定义与 <use> 引用必须对得上 */
const symbols = new Set();
for (const m of html.matchAll(/<symbol id="(i-[^"]+)"/g)) symbols.add(m[1]);

const used = new Set();
for (const m of html.matchAll(/<use href="#(i-[^"]+)"/g)) {
  used.add(m[1]);
  if (!symbols.has(m[1])) problems.push('引用了不存在的图标：' + m[1]);
}

const cells = (html.match(/class="icon-cell"/g) || []).length;
if (cells !== symbols.size) {
  problems.push('图标格子 ' + cells + ' 个、symbol ' + symbols.size + ' 个，数量不一致');
}
for (const id of symbols) {
  if (!used.has(id)) warnings.push('图标未被引用：' + id);
}

/* 3. 站内锚点必须有落点 */
for (const m of html.matchAll(/<a [^>]*href="#([^"]+)"/g)) {
  if (!ids.has(m[1])) problems.push('锚点没有落点：#' + m[1]);
}

/* 4. 渲染占位符不能落到页面上 */
for (const bad of ['undefined', 'NaN', '[object Object]']) {
  if (html.includes(bad)) warnings.push('页面包含占位符：' + bad);
}

for (const w of warnings) console.warn('WARN  ' + w);
for (const p of problems) console.error('FAIL  ' + p);
console.log('check-html: ' + cells + ' 个图标格 / ' + symbols.size + ' 个 symbol / ' + ids.size + ' 个 id，' +
  problems.length + ' 个问题，' + warnings.length + ' 个警告');
process.exit(problems.length ? 1 : 0);
