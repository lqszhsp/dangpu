// 从游戏源码里取出要翻译的中文：字符串、模板字符串、中文的对象键名。
// 模板里的 ${…} 记作 {0}、{1}……；HTML 按块切开，行内标签（b、span、img……）连同里头的东西也记作占位，
// 和 js/i18n.js 在页面上拼出来的样子一致——两边必须按同一套规矩切，查得到的才对得上。
import fs from 'node:fs';
import vm from 'node:vm';
import { loadGame } from '../lib/headless.mjs';

export const CJK = /[\u3400-\u9FFF\uF900-\uFAFF]/;
// 行内标签：在页面上会被当成一个占位，整句一起译；别的标签（div、p、button……）把句子切开
export const INLINE = new Set(['b', 'i', 'em', 'strong', 'small', 'span', 'img', 'a', 'u', 'sup', 'sub', 'kbd', 'code', 'mark', 'abbr']);
// 这些属性里的中文要译（悬停提示等）
export const ATTRS = new Set(['title', 'alt', 'placeholder', 'aria-label', 'data-tip']);
const KEYWORDS = new Set(['return', 'typeof', 'case', 'in', 'of', 'do', 'else', 'instanceof', 'new', 'delete', 'void', 'throw', 'yield', 'await']);

// ───────────── 词法：找出字面量 ─────────────

// 返回 [{ kind: 'str'|'tpl'|'id', parts: [文字…], exprs: [源码…], line, src }]
export function scanJS(code) {
  const out = [];
  let i = 0, prev = '';   // prev：上一个有意义的记号，用来分辨 / 是除号还是正则
  const lineAt = pos => code.slice(0, pos).split('\n').length;

  function skipStr(q) {        // i 指着开头的引号
    const start = i; i++;
    let s = '';
    while (i < code.length && code[i] !== q) {
      if (code[i] === '\\') { s += unescape(code.slice(i, i + 6)); i += escLen(code, i); continue; }
      if (code[i] === '\n') break;
      s += code[i++];
    }
    i++;
    return { s, start };
  }
  function skipRegex() {
    i++;
    let cls = false;
    while (i < code.length) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '[') cls = true; else if (c === ']') cls = false;
      else if (c === '/' && !cls) { i++; break; }
      else if (c === '\n') break;
      i++;
    }
    while (/[a-z]/i.test(code[i] || '')) i++;
  }
  function tpl() {             // i 指着反引号
    const start = i; i++;
    const parts = [''], exprs = [];
    while (i < code.length && code[i] !== '`') {
      if (code[i] === '\\') { parts[parts.length - 1] += unescape(code.slice(i, i + 6)); i += escLen(code, i); continue; }
      if (code[i] === '$' && code[i + 1] === '{') {
        i += 2;
        const e0 = i;
        walk('}');
        exprs.push(code.slice(e0, i));
        i++;   // }
        parts.push('');
        continue;
      }
      parts[parts.length - 1] += code[i++];
    }
    i++;
    if (parts.some(p => CJK.test(p))) out.push({ kind: 'tpl', parts, exprs, line: lineAt(start), src: code.slice(start, i) });
  }
  // 扫到配对的 close 为止（close 为空就扫到底）
  function walk(close) {
    let depth = 0;
    while (i < code.length) {
      const c = code[i];
      if (close && depth === 0 && c === close) return;
      if (c === '/' && code[i + 1] === '/') { while (i < code.length && code[i] !== '\n') i++; continue; }
      if (c === '/' && code[i + 1] === '*') { i = code.indexOf('*/', i + 2) + 2; if (i < 2) i = code.length; continue; }
      if (c === '"' || c === "'") {
        const { s, start } = skipStr(c);
        if (CJK.test(s)) out.push({ kind: 'str', parts: [s], exprs: [], line: lineAt(start), src: code.slice(start, i) });
        prev = 'x'; continue;
      }
      if (c === '`') { tpl(); prev = 'x'; continue; }
      if (c === '/') {
        if (!prev || /[(,=:[!&|?{};+\-*%<>~^]$/.test(prev) || KEYWORDS.has(prev)) { skipRegex(); prev = 'x'; continue; }
        i++; prev = '/'; continue;
      }
      if (/[\s]/.test(c)) { i++; continue; }
      if (/[\p{L}_$\d]/u.test(c)) {
        const s0 = i;
        while (i < code.length && /[\p{L}\p{N}_$.]/u.test(code[i])) i++;
        const w = code.slice(s0, i);
        if (CJK.test(w)) out.push({ kind: 'id', parts: [w], exprs: [], line: lineAt(s0), src: w });
        prev = w; continue;
      }
      if (c === '{' || c === '(' || c === '[') depth++;
      if (c === '}' || c === ')' || c === ']') depth--;
      prev = c; i++;
    }
  }
  walk('');
  return out;
}

function escLen(code, i) {
  const n = code[i + 1];
  if (n === 'u') return code[i + 2] === '{' ? code.indexOf('}', i) - i + 1 : 6;
  if (n === 'x') return 4;
  return 2;
}
function unescape(s) {
  const n = s[1];
  if (n === 'n') return '\n';
  if (n === 't') return '\t';
  if (n === 'u' && s[2] !== '{') return String.fromCharCode(parseInt(s.slice(2, 6), 16));
  if (n === 'x') return String.fromCharCode(parseInt(s.slice(2, 4), 16));
  if (n === '\n') return '';
  return n;
}

// ───────────── 切成要译的句子 ─────────────

// 占位记号：私用区字符。js/i18n.js 页面上也用同一段
export const PH = n => String.fromCharCode(0xE000 + n);
export const PH_RE = /[\uE000-\uE3FF]/;

// 一段模板 → 若干条“句子”：{ key }，key 里的占位写成 {0}、{1}
export function segments(lit) {
  let sk = '';
  lit.parts.forEach((p, k) => { sk += p; if (k < lit.exprs.length) sk += PH(k); });
  const out = [];
  const runs = splitHTML(sk, out);
  for (const r of runs) pushRun(r, out);
  return out;
}

// 把带标签的文字切成块：块里的行内标签换成占位；属性里的中文、行内标签里的文字另外成句
function splitHTML(sk, attrOut) {
  const runs = [];
  let cur = '', i = 0, n = 0x100;   // 行内标签的占位编号从 0x100 起，不与 ${} 撞
  const stack = [];               // 行内标签：[开始时的 cur, 标签名]
  while (i < sk.length) {
    const c = sk[i];
    const m = c === '<' && /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/.exec(sk.slice(i, i + 40));
    // 标签外写着的属性（拼进标签里的片段，如 'disabled title="好感 30 才肯收"'）
    const a = !m && /^([\w-]+)="([^"]*)"/.exec(sk.slice(i, i + 400));
    if (a && ATTRS.has(a[1]) && (i === 0 || /\s/.test(sk[i - 1]))) { if (CJK.test(a[2])) pushRun(a[2], attrOut); i += a[0].length; continue; }
    if (!m) { cur += c; i++; continue; }
    // 找标签的结尾（跳过引号里的 >）
    let j = i + 1, q = null;
    for (; j < sk.length; j++) {
      if (q) { if (sk[j] === q) q = null; continue; }
      if (sk[j] === '"' || sk[j] === "'") q = sk[j];
      else if (sk[j] === '>') break;
    }
    const tag = sk.slice(i, j + 1), name = m[1].toLowerCase(), close = tag[1] === '/';
    for (const a of tag.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)) if (ATTRS.has(a[1]) && CJK.test(a[2])) pushRun(a[2], attrOut);
    i = j + 1;
    if (!INLINE.has(name)) { runs.push(cur); cur = ''; stack.length = 0; continue; }
    const selfClose = name === 'img' || tag.endsWith('/>');
    if (selfClose) { cur += PH(n++); continue; }
    if (!close) { stack.push([cur, name]); cur = ''; continue; }
    // 行内标签收尾：里头的文字自成一句，外头记一个占位
    const top = stack.pop();
    if (!top) { cur += PH(n++); continue; }
    runs.push(cur);
    cur = top[0] + PH(n++);
  }
  // 没收尾的行内标签（标签开在 ${} 外、收在 ${} 里之类）：外头的也算一块
  while (stack.length) { const top = stack.pop(); runs.push(cur); cur = top[0] + PH(n++); }
  runs.push(cur);
  return runs;
}

function pushRun(run, out) {
  for (const line of run.split(/\n/)) {
    const key = normKey(line);
    if (key && CJK.test(key) && !/\\[dswb]|\(\?[:!=]/.test(key)) out.push(key);   // 拼正则用的字串不算
  }
}

// 与 js/i18n.js 的 normSkeleton 同一套：去掉首尾空白、HTML 实体还原、相邻占位（中间只有空白）并成一个、编号从 0 排
export function normKey(s) {
  s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
  s = s.replace(/[ \t\r]+/g, ' ').trim();
  s = s.replace(/[\uE000-\uE3FF](?:\s*[\uE000-\uE3FF])+/g, m => m[0]);
  let k = 0;
  const seen = new Map();
  return s.replace(/[\uE000-\uE3FF]/g, ch => { if (!seen.has(ch)) seen.set(ch, k++); return `{${seen.get(ch)}}`; });
}

// ───────────── 整个游戏 ─────────────

// 页面上显示、却是由数据现算出来的字（源码里没有原样）：[出处, 在游戏里求值的表达式（返回字串数组）]
const DERIVED = [
  ['js/ui.js 加料按钮', "Object.values(LACE).map(L => L.verb.replace('了', ''))"],
];

export function gameFiles(GAME) {
  const html = fs.readFileSync(`${GAME}/index.html`, 'utf8');
  return [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m => m[1]).filter(f => !f.startsWith('js/i18n'));
}

// 全部要译的句子：Map(key → [{ at, src }])
export function extractAll(GAME) {
  const keys = new Map();
  const add = (k, at, src) => {
    if (!keys.has(k)) keys.set(k, []);
    const l = keys.get(k);
    if (l.length < 3) l.push({ at, src: src.length > 400 ? src.slice(0, 400) + '…' : src });
  };
  for (const f of gameFiles(GAME)) {
    const code = fs.readFileSync(`${GAME}/${f}`, 'utf8');
    for (const lit of scanJS(code)) for (const k of segments(lit)) add(k, `${f}:${lit.line}`, lit.src);
  }
  // index.html 里写死的字
  const html = fs.readFileSync(`${GAME}/index.html`, 'utf8').replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '');
  for (const k of segments({ parts: [html.replace(/^[\s\S]*?<body>/, '')], exprs: [] })) add(k, 'index.html', k);
  const title = /<title>([^<]+)<\/title>/.exec(html);
  if (title) add(normKey(title[1]), 'index.html', title[1]);
  // 由数据现算、源码里找不到原样的字
  const ctx = loadGame([], { quiet: true });
  for (const [at, expr] of DERIVED) for (const k of vm.runInContext(expr, ctx)) if (CJK.test(k)) add(normKey(k), at, expr);
  return keys;
}
