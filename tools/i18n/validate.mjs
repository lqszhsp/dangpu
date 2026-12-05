#!/usr/bin/env node
// 校验译好的一批：node tools/i18n/validate.mjs 005   （对照 todo/005.json 查 done/005.json：句句都在、占位一致、不剩中文）
import fs from 'node:fs';
const n = process.argv[2].padStart(3, '0'), dir = new URL('.', import.meta.url).pathname;
const todo = JSON.parse(fs.readFileSync(`${dir}todo/${n}.json`, 'utf8'));
let done;
try { done = JSON.parse(fs.readFileSync(`${dir}done/${n}.json`, 'utf8')); } catch (e) { console.log(`done/${n}.json 读不出来：${e.message}`); process.exit(1); }
const holes = s => [...String(s).matchAll(/\{(\d+|[a-zA-Z]\w*)\}/g)].map(m => m[1]).sort().join(',');
const errs = [];
for (const { k } of todo) {
  const v = done[k];
  if (v == null) errs.push(`缺：${k}`);
  else if (holes(k) !== holes(v)) errs.push(`占位不一致：${k} → ${v}`);
  else if (/[\u3400-\u9FFF\uF900-\uFAFF]/.test(v)) errs.push(`还有中文：${k} → ${v}`);
}
for (const k of Object.keys(done)) if (!todo.some(t => t.k === k)) errs.push(`多出来的键（和 todo 里的不完全一样？）：${k}`);
if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
console.log(`✓ ${n}：${todo.length} 句`);
