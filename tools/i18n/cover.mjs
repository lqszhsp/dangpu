#!/usr/bin/env node
// 英文版实测：无界面开几局，随手乱点，把界面写出的每一块 HTML、每句来客的话、每个确认框都按页面上的同一套规矩译一遍，
// 列出译不通、还剩中文的地方（拼出来的句子词典里对不上）。
//   node tools/i18n/cover.mjs [--games 6] [--steps 400] [--out 文件]
// 拼句子的写法改了、或者加了新的拼法，跑一遍看看；列出来的多半要在源码里改成整句模板，或在词典里补一条句式
import fs from 'node:fs';
import vm from 'node:vm';
import { boot, screen, els } from '../play/engine.mjs';
import { translator } from './i18n.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
const GAMES = +arg('games', 6), STEPS = +arg('steps', 400), OUT = arg('out', null);
const tx = translator();
const CJK = /[\u3400-\u9FFF\uF900-\uFAFF]/;

// ───────────── 与 js/i18n.js 一样的切法 ─────────────

const INLINE = new Set(['b', 'i', 'em', 'strong', 'small', 'span', 'img', 'a', 'u', 'sup', 'sub', 'kbd', 'code', 'mark', 'abbr']);
const ATTRS = ['title', 'alt', 'placeholder', 'aria-label', 'data-tip'];
const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source']);
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

function parse(html) {
  const root = { tag: 'root', attrs: {}, kids: [] }, stack = [root];
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith('<!--')) continue;
    if (m[3] != null) { stack[stack.length - 1].kids.push({ text: unesc(m[3]) }); continue; }
    const tag = m[1].toLowerCase();
    if (m[0].startsWith('</')) { const i = stack.map(n => n.tag).lastIndexOf(tag); if (i > 0) stack.length = i; continue; }
    const attrs = {};
    for (const a of m[2].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1]] = unesc(a[2] ?? a[3] ?? a[4] ?? '');
    const node = { tag, attrs, kids: [] };
    stack[stack.length - 1].kids.push(node);
    if (!VOID.has(tag) && !m[0].endsWith('/>')) stack.push(node);
  }
  return root;
}

const miss = new Map();
let total = 0, bad = 0;
const note = (s, where) => { bad++; const k = s.trim().slice(0, 300); const o = miss.get(k) || { n: 0, where }; o.n++; miss.set(k, o); };
const check = (s, where) => { total++; const t = tx(s); if (CJK.test(t)) note(s, where); };

function walk(n, where) {
  if (n.tag === 'script' || n.tag === 'style' || n.attrs.translate === 'no') return;
  for (const a of ATTRS) if (n.attrs[a] && CJK.test(n.attrs[a])) check(n.attrs[a], where);
  let run = [];
  const flush = () => { if (run.length) checkRun(run, where); run = []; };
  for (const k of n.kids) {
    if (k.text != null || INLINE.has(k.tag)) run.push(k); else flush();
  }
  flush();
  for (const k of n.kids) if (k.text == null) walk(k, where);
}

function checkRun(run, where) {
  if (!run.some(n => n.text != null && CJK.test(n.text))) return;
  if (!run.some(n => n.text == null)) { for (const n of run) if (CJK.test(n.text)) check(n.text, where); return; }
  let sk = '', g = -1, inG = false;
  for (const n of run) {
    if (n.text == null || (inG && !n.text.trim())) { if (!inG) { g++; sk += String.fromCharCode(0xE000 + g); inG = true; } continue; }
    inG = false; sk += n.text;
  }
  total++;
  const t = tx(sk);
  const ok = !CJK.test(t) && [...Array(g + 1).keys()].every(i => t.split(String.fromCharCode(0xE000 + i)).length === 2);
  if (ok) return;
  // 整句不通：页面上会退回一段段文字分别译
  const parts = run.filter(n => n.text != null && CJK.test(n.text));
  if (parts.every(n => !CJK.test(tx(n.text)))) return;
  if (process.env.I18N_DEBUG) console.error(JSON.stringify({ skc: [...sk].map(c => c.charCodeAt(0).toString(16)), tc: [...t].map(c => c.charCodeAt(0).toString(16)), run: run.map(n => n.text ?? `<${n.tag}>`) }));
  note(sk.replace(/[\uE000-\uE3FF]/g, '｛·｝'), where);
}

// ───────────── 乱点几局 ─────────────

const END = ['deed', 'heat', 'injured', 'poisoned'];
const SKIP_ACTS = new Set(['to-title', 'save-quit', 'lang', 'menu', 'modal-close-title']);
function play(seed, start) {
  const ctx = boot(seed);
  const rnd = vm.runInContext('Math.random', ctx);
  ctx.__speech = [];
  vm.runInContext(`{ const rs = renderSpeech; renderSpeech = t => { __speech.push(t); rs(t); }; }`, ctx);
  ctx.__start = start;
  vm.runInContext(`newGame('normal', __start); enterGame(); showIntro();`, ctx);
  const seen = new Set();
  const harvest = () => {
    for (const [sel, el] of els) {
      const h = el.innerHTML;
      if (!h || seen.has(h) || !CJK.test(h)) continue;
      seen.add(h);
      if (sel === '#speech') continue;   // 来客的话另外按原句查（页面上先整句译好再标字眼）
      walk(parse(h), sel);
    }
    for (const t of ctx.__speech.splice(0)) if (CJK.test(t) && !seen.has(t)) { seen.add(t); check(t, '来客说'); }
    for (const t of ctx.__confirms.splice(0)) check(t, '确认框');
    for (const t of ctx.__toasts.splice(0)) if (CJK.test(t)) check(t, '提示条');
  };
  for (let step = 0; step < STEPS; step++) {
    if (vm.runInContext('!S || S.over', ctx)) { harvest(); break; }
    const s = screen(ctx);
    harvest();
    // 偶尔看看货：详情卡与悬停提示
    if (rnd() < 0.15) {
      const uids = vm.runInContext('Object.keys(S.items)', ctx);
      if (uids.length) {
        ctx.__uid = +uids[Math.floor(rnd() * uids.length)];
        try { const tip = vm.runInContext('__set("sel", __uid); __set("peek", __uid); renderAll(); itemTip(S.items[__uid])', ctx); if (!seen.has(tip)) { seen.add(tip); walk(parse(tip), '#tooltip'); } } catch (e) { /* 这件货看不了 */ }
        continue;
      }
    }
    const btns = (s.modalBtns || s.buttons).filter(b => !SKIP_ACTS.has(b.act));
    if (!btns.length) break;
    // 晚上多半去歇息，免得一直在拾荒里打转
    const b = btns.find(x => x.act === 'sleep') && rnd() < 0.3 ? btns.find(x => x.act === 'sleep') : btns[Math.floor(rnd() * btns.length)];
    ctx.__btn = { dataset: b.data, disabled: false, closest: () => null, classList: { contains: () => false }, value: '' };
    ctx.__act = b.act;
    try { vm.runInContext(`{ const fn = __H[__act]; if (fn) fn(__btn); if (S && typeof renderCard === 'function') renderCard(); }`, ctx); } catch (e) { /* 乱点难免点出错，接着点 */ }
  }
  harvest();
  // 乱点很少点到收场：轮流逼出四种结局，看结局画面与收场画像（蛛网图上每样脾性的解读也看）
  ctx.__end = END[seed % END.length];
  try {
    vm.runInContext(`if (S && !S.over) {
      if (__end === 'deed') { S.stones = deedPrice() + 800; buyDeed(); }
      else if (__end === 'heat') { S.heat = 100; checkHeat(); }
      else dieMe(__end, '');
    }
    closeModal(); if (S && S.over) showEnding();`, ctx);   // checkOver 靠 $('.m-ending') 判断，假 DOM 里总找得到，直接画
    harvest();
    for (const t of vm.runInContext('PF ? PF.sc.map(traitRead) : []', ctx)) walk(parse(t), '收场画像');
  } catch (e) { console.error(`结局没逼出来（${ctx.__end}）：${e.message}`); }
  return vm.runInContext('S ? S.day : 0', ctx);
}

const starts = ['apprentice', 'water', 'fence', 'alchemist', 'gu', 'corpse', 'digger', 'tamer', 'talisman', 'smith', 'nothing'];
const days = [];
const SEED = +arg('seed', 1000);
for (let g = 0; g < GAMES; g++) days.push(play(SEED + g * 7919, starts[g % starts.length]));

const list = [...miss.entries()].sort((a, b) => b[1].n - a[1].n);
console.log(`玩了 ${GAMES} 局（各到第 ${days.join('、')} 日），查了 ${total} 句，${bad} 句（${list.length} 种）还剩中文：`);
list.slice(0, 40).forEach(([k, o]) => console.log(`  ${o.n}× [${o.where}] ${k.replace(/\n/g, '⏎').slice(0, 160)}`));
if (OUT) fs.writeFileSync(OUT, JSON.stringify(list.map(([k, o]) => ({ k, ...o })), null, 1));
