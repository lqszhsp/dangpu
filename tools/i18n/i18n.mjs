#!/usr/bin/env node
// 游戏的英文版：js/i18n/en.js 是词典（中文 → 英文），js/i18n.js 在页面上照着译。这个工具从源码里取句子、对账。
//   node tools/i18n/i18n.mjs check            对账：源码里每一句都要有译文，占位 {0}… 一个不能少；cast.mjs ready 上线检查也跑这一项
//   node tools/i18n/i18n.mjs missing [每批条数] 缺的译文分批写到 tools/i18n/todo/NNN.json（带出处与源码），译好写成 tools/i18n/done/NNN.json：{ 中文: 英文 }
//   node tools/i18n/i18n.mjs merge            把 tools/i18n/done/*.json 并进词典（占位对不上的不收，列出来），并进去的批次随即删掉
//   node tools/i18n/i18n.mjs prune            删掉源码里已经没有的句子
//   node tools/i18n/i18n.mjs tx <中文>         用页面上同一套规则译一句，看效果
// 译名约定见 tools/guide/en-terms.md；攻略的 tools/guide/en.json 里有的名称、说明，新句子先照它填上
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { extractAll } from './scan.mjs';
import { GAME } from '../lib/headless.mjs';

const DICT = path.join(GAME, 'js/i18n/en.js');
const TODO = path.join(GAME, 'tools/i18n/todo'), DONE = path.join(GAME, 'tools/i18n/done');
const GUIDE = path.join(GAME, 'tools/guide/en.json');

export function readDict() {
  if (!fs.existsSync(DICT)) return { dict: {}, names: {} };
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(`${fs.readFileSync(DICT, 'utf8')}\nglobalThis.__d = { dict: I18N_EN, names: I18N_EN_NAMES };`, ctx);
  return ctx.__d;
}

export function writeDict({ dict, names }) {
  const body = o => Object.keys(o).sort().map(k => `${JSON.stringify(k)}: ${JSON.stringify(o[k])},`).join('\n');
  fs.mkdirSync(path.dirname(DICT), { recursive: true });
  fs.writeFileSync(DICT, `// 英文词典（中文 → 英文）：tools/i18n/i18n.mjs 维护，js/i18n.js 照着把页面译成英文。{0}、{1}…… 是占位，英文里可以换位置，一个不能少
// I18N_EN_NAMES：随机生成的路人名字，按派系：姓用拼音，名换成英文（写作“名 姓”；名里带 {s} 的是句式，如 Third {s}）
'use strict';
const I18N_EN_NAMES = {
${Object.entries(names).map(([f, n]) => ` ${f}: {\n  sur: {\n${body(n.sur || {})}\n  },\n  given: {\n${body(n.given || {})}\n  },\n },`).join('\n')}
};
const I18N_EN = {
${body(dict)}
};
`);
}

const holes = s => [...String(s).matchAll(/\{(\d+|[a-zA-Z]\w*)\}/g)].map(m => m[1]).sort().join(',');
const CJK = /[\u3400-\u9FFF\uF900-\uFAFF]/;

// 译文的毛病：占位对不上、还有中文
function badValue(k, v) {
  if (typeof v !== 'string' || !v.trim()) return '空的';
  if (holes(k) !== holes(v)) return `占位对不上（${holes(k) || '无'} → ${holes(v) || '无'}）`;
  if (CJK.test(v)) return '译文里还有中文';
  return null;
}

function check() {
  const keys = extractAll(GAME), { dict } = readDict();
  const missing = [...keys.keys()].filter(k => dict[k] == null);
  const bad = Object.entries(dict).map(([k, v]) => [k, badValue(k, v)]).filter(([, e]) => e);
  const errs = [];
  if (missing.length) errs.push(`英文词典缺 ${missing.length} 句（共 ${keys.size} 句），如：${missing.slice(0, 5).join(' / ')}……运行 missing 分批列出来，译好用 merge 并进 js/i18n/en.js`);
  if (bad.length) errs.push(`英文词典有 ${bad.length} 句译文不对：${bad.slice(0, 5).map(([k, e]) => `${k}：${e}`).join(' / ')}`);
  return { errs, keys, missing };
}

function missingCmd(per = 250) {
  const keys = extractAll(GAME), { dict } = readDict();
  let guide = {};
  try { guide = JSON.parse(fs.readFileSync(GUIDE, 'utf8')); } catch (e) { /* 没有攻略词表 */ }
  // 攻略里译过的名称、说明直接用
  let filled = 0;
  for (const k of keys.keys()) if (dict[k] == null && guide[k] && !badValue(k, guide[k])) { dict[k] = guide[k]; filled++; }
  if (filled) { writeDict({ ...readDict(), dict }); console.log(`照攻略词表填了 ${filled} 句`); }
  const todo = [...keys.entries()].filter(([k]) => dict[k] == null);
  fs.rmSync(TODO, { recursive: true, force: true });
  fs.mkdirSync(TODO, { recursive: true });
  // 同一个文件的放一批，上下文连着
  todo.sort((a, b) => a[1][0].at.localeCompare(b[1][0].at, 'en', { numeric: true }));
  let n = 0;
  for (let i = 0; i < todo.length; i += per) {
    const batch = todo.slice(i, i + per).map(([k, ctx]) => ({ k, at: ctx.map(c => c.at).join(' '), src: ctx[0].src === k ? undefined : ctx[0].src }));
    fs.writeFileSync(path.join(TODO, `${String(++n).padStart(3, '0')}.json`), JSON.stringify(batch, null, 1));
  }
  console.log(`缺 ${todo.length} 句，分 ${n} 批写到 ${path.relative(GAME, TODO)}/`);
}

function merge() {
  const d = readDict();
  if (!fs.existsSync(DONE)) { console.log('没有 tools/i18n/done/'); return; }
  let ok = 0;
  const rej = [];
  for (const f of fs.readdirSync(DONE).filter(f => f.endsWith('.json')).sort()) {
    const o = JSON.parse(fs.readFileSync(path.join(DONE, f), 'utf8'));
    for (const [k, v] of Object.entries(o)) {
      if (k === '__names') { for (const [f, n] of Object.entries(v)) { const t = d.names[f] = d.names[f] || { sur: {}, given: {} }; Object.assign(t.sur, n.sur); Object.assign(t.given, n.given); } continue; }
      const e = badValue(k, v);
      if (e) { rej.push(`${f} ${k}：${e}`); continue; }
      d.dict[k] = v; ok++;
    }
  }
  writeDict(d);
  // 并进去的批次删掉：留着下回再 merge，会把后来改过的译文又盖回去
  for (const f of fs.readdirSync(DONE).filter(f => f.endsWith('.json'))) fs.rmSync(path.join(DONE, f));
  console.log(`并进 ${ok} 句`);
  if (rej.length) { console.log(`不收 ${rej.length} 句：`); rej.slice(0, 40).forEach(r => console.log(`  ${r}`)); }
}

function prune() {
  const keys = extractAll(GAME), d = readDict();
  const gone = Object.keys(d.dict).filter(k => !keys.has(k));
  gone.forEach(k => delete d.dict[k]);
  writeDict(d);
  console.log(`删掉 ${gone.length} 句`);
}

// 页面上的那套译法，拿到 node 里用
export function translator() {
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(DICT, 'utf8') + '\n' + fs.readFileSync(path.join(GAME, 'js/i18n.js'), 'utf8')
    + '\nI18N.on = true; I18N.lang = "en"; globalThis.__tx = I18N.tx;', ctx);
  return ctx.__tx;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === 'check') {
    const { errs, keys } = check();
    if (errs.length) { errs.forEach(e => console.error(`✗ ${e}`)); process.exit(1); }
    console.log(`✓ 英文词典齐全：${keys.size} 句`);
  } else if (cmd === 'missing') missingCmd(+rest[0] || 250);
  else if (cmd === 'merge') merge();
  else if (cmd === 'prune') prune();
  else if (cmd === 'tx') console.log(translator()(rest.join(' ')));
  else { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).join('\n')); process.exit(cmd ? 1 : 0); }
}
