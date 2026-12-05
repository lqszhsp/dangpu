#!/usr/bin/env node
// 命令行玩游戏：给测试玩家（人或 AI）用。载入完整的游戏（含界面 ui.js），用一个假 DOM 接住界面写出的 HTML，
// 把当前画面转成文字，按钮编号，照编号点。每局一份命令日志，每次调用都用同一颗种子从头重放——弹窗、议价进度都还原得出来。
//   node tools/play/play.mjs <局目录> new <开局id> [--diff normal] [--seed N] [--cap 天数]   新开一局（开局 id 见攻略 guide/start.md）；--cap：测试只玩到第几日
//   node tools/play/play.mjs <局目录> look                 看当前画面
//   node tools/play/play.mjs <局目录> click <编号>          点画面上第几个按钮（编号每次看画面都会变，先 look 再点）
//   node tools/play/play.mjs <局目录> price <数>            议价时拖价钱滑杆到这个数（画面上写着范围）
//   node tools/play/play.mjs <局目录> sel <uid> | unsel     选中 / 放下一件货（选中后画面会多出这件货能做的事）
//   node tools/play/play.mjs <局目录> move <uid> <格子id> [x y]   把货拖到某个格子（库房 store、陈列 display、地上 floor、设备的入料格等，画面上列着格子 id）
//   node tools/play/play.mjs <局目录> trash <uid>           把货丢掉
//   node tools/play/play.mjs <局目录> tip <uid>             悬停看这件货的详情
//   node tools/play/play.mjs <局目录> next                 自动点掉只有一个按钮的弹窗（夜间报告、成交结果、“继续”……），停在要拿主意的画面
//   node tools/play/play.mjs <局目录> status               一行 JSON：第几日、灵石、关注、伤毒、是否结局（给测试汇总用）
//   node tools/play/play.mjs <局目录> history [n]           最近 n 条命令
//   node tools/play/play.mjs <局目录> tactics              重放整局，统计用过的手段（议价、作伪、下药、出卖……）与丰富度，一行 JSON
//   node tools/play/play.mjs <局目录> behaviors            重放整局，对账多物品行为（合成配方、加料……）：材料出现过没有、有过几夜机会、实际做了几次
// 一次可以连着做几件事：用 ; 隔开，例如  click 3 ; look
// 规则：只能这样玩。别改游戏文件、别改局目录里的 log.jsonl——那等于作弊，测试作废。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { els, stripTags, boot, screen, noChoice, TACTIC_HOOKS, tacticsOf, BEHAVIOR_HOOKS, behaviorsOf } from './engine.mjs';

// ───────────── 命令 ─────────────

const dir = process.argv[2];
if (!dir || dir.startsWith('-')) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 17).join('\n').replace(/^\/\/ ?/gm, '')); process.exit(0); }
const LOG = path.join(dir, 'log.jsonl'), META = path.join(dir, 'meta.json');
const rest = process.argv.slice(3).join(' ').split(/\s*;\s*/).map(s => s.trim()).filter(Boolean);

function act(ctx, cmd, live) {
  const [op, ...a] = cmd.split(/\s+/);
  const S = () => vm.runInContext('S', ctx);
  ctx.__toasts.length = 0; ctx.__confirms.length = 0;
  const run = code => vm.runInContext(code, ctx);
  switch (op) {
    case 'look': case 'status': case 'history': case 'tip': case 'next': return null;
    case 'click': {
      // 日志里记的是按钮本身（act 与数据），不是编号：重放不受画面变化影响
      const b = live ? live.buttons[+a[0] - 1] : JSON.parse(cmd.slice(6));
      if (!b) throw new Error(`没有编号 ${a[0]} 的按钮（先 look）`);
      ctx.__btn = { dataset: b.data, disabled: false, closest: () => null, classList: { contains: () => false }, value: '' };
      ctx.__act = b.act;
      run(`{ const fn = __H[__act]; if (!fn) throw new Error('这个按钮没有动作：' + __act); fn(__btn); if (S && typeof renderCard === 'function') renderCard(); }`);
      return `click ${JSON.stringify({ act: b.act, data: b.data, label: b.label })}`;
    }
    case 'price': {
      const r = els.get('#h-range');
      if (!r || !r.oninput) throw new Error('现在没有价钱滑杆');
      r.value = String(+a[0]); r.oninput();
      return `price ${+a[0]}`;
    }
    case 'sel': case 'unsel': {
      const uid = op === 'sel' ? +a[0] : null;
      if (uid != null && !S().items[uid]) throw new Error(`没有 #${uid} 这件货`);
      ctx.__uid = uid; run('__set("sel", __uid); __set("peek", __uid); renderAll();');
      return op === 'sel' ? `sel ${uid}` : 'unsel';
    }
    case 'move': {
      const [uid, gid, x, y] = a; ctx.__mv = { uid: +uid, gid, x: x != null ? +x : null, y: y != null ? +y : null };
      const err = run(`(() => { const it = S.items[__mv.uid]; if (!it) return '没有这件货';
        if (!S.grids[__mv.gid]) return '没有格子 ' + __mv.gid;
        let p = __mv.x != null ? { x: __mv.x, y: __mv.y } : findSpot(__mv.gid, it);
        if (!p) return '那个格子放不下这件货';
        const why = typeof placeMoved === 'function' ? placeMoved(it, __mv.gid, p.x, p.y) : placeItem(it, __mv.gid, p.x, p.y);
        renderAll(); return typeof why === 'string' ? why : null; })()`);
      if (err) throw new Error(err);
      return `move ${a.join(' ')}`;
    }
    case 'trash': {
      ctx.__uid = +a[0];
      const err = run(`(() => { const it = S.items[__uid]; if (!it) return '没有这件货'; if (S.scav && S.scav.pending === it.uid) S.scav.pending = null; destroyItem(it); __set('sel', null); renderAll(); return null; })()`);
      if (err) throw new Error(err);
      return `trash ${+a[0]}`;
    }
    default: throw new Error(`不认得的命令：${op}`);
  }
}

function replay(instrument = false) {
  if (!fs.existsSync(META)) throw new Error(`${dir} 还没开局：先 new <开局id>`);
  const meta = JSON.parse(fs.readFileSync(META, 'utf8'));
  const ctx = boot(meta.seed);
  if (instrument === 'tactics') vm.runInContext(TACTIC_HOOKS, ctx);
  if (instrument === 'behaviors') { vm.runInContext(fs.readFileSync(new URL('./behaviors.js', import.meta.url), 'utf8'), ctx, { filename: 'behaviors.js' }); vm.runInContext(BEHAVIOR_HOOKS, ctx); }
  ctx.__meta = meta;
  vm.runInContext(`newGame(__meta.diff, __meta.start); enterGame(); showIntro();`, ctx);
  const log = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
  for (const [i, l] of log.entries()) {
    const [op, ...a] = l.cmd.split(' ');
    try { act(ctx, l.cmd, null); if (String(instrument).startsWith('dumpat:') && !ctx.__dump && vm.runInContext('S.day', ctx) >= +String(instrument).slice(7) && vm.runInContext('S.phase', ctx) === 'morning' && !vm.runInContext('!!modal', ctx)) ctx.__dump = vm.runInContext('JSON.stringify(S)', ctx); }
    catch (e) { throw new Error(`重放第 ${i + 1} 条命令（${l.cmd}）出错：${e.message}——日志被改过，或游戏代码变了`); }
  }
  return { ctx, meta, log };
}

const status = ctx => vm.runInContext(`(() => ({ day: S.day, cap: __meta.cap, phase: S.phase, stones: S.stones, heat: S.heat, rentDue: S.rentDue, rent: rentAmount(), deed: deedPrice(),
  conds: condList('me').map(c => c.label), realm: realmName(), virtue: S.virtue, kills: S.stats.kills || 0,
  fate: S.fate ? { total: S.fate.total, erupted: S.fate.erupted, buried: S.fate.buried, busts: S.fate.busts, infamy: S.fate.infamy, pending: S.fate.debts.length } : null,
  over: S.over ? { win: S.over.win, title: S.over.title, text: S.over.text } : null }))()`, ctx);

try {
  if (rest[0] && rest[0].startsWith('new')) {
    const [, start, ...opt] = rest[0].split(/\s+/);
    const o = k => { const i = opt.indexOf(`--${k}`); return i >= 0 ? opt[i + 1] : null; };
    if (fs.existsSync(LOG) && fs.readFileSync(LOG, 'utf8').trim()) throw new Error(`${dir} 已经有一局在玩了`);
    fs.mkdirSync(dir, { recursive: true });
    const meta = { start, diff: o('diff') || 'normal', seed: +(o('seed') || Math.floor(Math.random() * 1e9)), cap: o('cap') ? +o('cap') : null, created: new Date().toISOString() };
    const probe = boot(meta.seed);
    if (!vm.runInContext(`STARTS.some(s => s.id === ${JSON.stringify(start)})`, probe)) throw new Error(`没有开局 ${start}：可选 ${vm.runInContext('STARTS.map(s => s.id).join(" ")', probe)}`);
    fs.writeFileSync(META, JSON.stringify(meta, null, 1)); fs.writeFileSync(LOG, '');
    rest.splice(0, 1, 'look');
  }
  if (rest[0] === 'tactics') { const r = replay('tactics'); console.log(JSON.stringify(tacticsOf(r.ctx, r.log))); process.exit(0); }
  // 导出第 N 日早上的存档（JSON），给 tools/playtest/gu 的实测当起点：node tools/play/play.mjs <局目录> dumpat <日>
  if (rest[0].startsWith('dumpat')) { const r = replay('dumpat:' + rest[0].split(' ')[1]); console.log(r.ctx.__dump || 'none'); process.exit(0); }
  if (rest[0] === 'behaviors') { const r = replay('behaviors'); console.log(JSON.stringify(behaviorsOf(r.ctx))); process.exit(0); }
  const { ctx, log, meta } = replay();
  const capped = () => meta.cap && vm.runInContext('S.day', ctx) > meta.cap;
  let last = null;
  for (const cmd of rest.length ? rest : ['look']) {
    const live = screen(ctx);
    if (vm.runInContext('S && S.over', ctx) && !/^(look|status|history|tip)/.test(cmd)) throw new Error('这一局已经结束了');
    if (capped() && !/^(look|status|history|tip)/.test(cmd)) throw new Error(`测试只玩到第 ${meta.cap} 日，你已经撑过来了：停手，写汇报`);
    const rec = act(ctx, cmd, live);
    if (rec) { fs.appendFileSync(LOG, JSON.stringify({ cmd: rec, day: vm.runInContext('S.day', ctx), at: log.length + 1 }) + '\n'); log.push({ cmd: rec }); }
    last = { cmd, toasts: [...ctx.__toasts], confirms: [...ctx.__confirms] };
    if (cmd.startsWith('tip')) {
      ctx.__uid = +cmd.split(/\s+/)[1];
      console.log(vm.runInContext(`S.items[__uid] ? itemTip(S.items[__uid]) : '没有这件货'`, ctx).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      continue;
    }
    if (cmd === 'status') { console.log(JSON.stringify(status(ctx))); continue; }
    if (cmd === 'next') {
      // 连点没得选的画面，停在要拿主意的地方；点过的都照常记进日志
      const skipped = [];
      for (let k = 0; k < 40; k++) {
        const s = screen(ctx);
        if (vm.runInContext('S && S.over', ctx) || capped() || !noChoice(s)) break;
        const b = s.modalBtns[0];
        const head = s.text.split('【弹窗】\n')[1]?.split('\n')[0] || '';
        const rec = act(ctx, `click ${JSON.stringify(b)}`, null);
        fs.appendFileSync(LOG, JSON.stringify({ cmd: rec, day: vm.runInContext('S.day', ctx), at: log.length + 1 }) + '\n'); log.push({ cmd: rec });
        skipped.push(`${head}→${b.label}`);
        last.toasts.push(...ctx.__toasts);
      }
      if (skipped.length) last.toasts.unshift(`自动点过 ${skipped.length} 个没得选的画面：${skipped.join('；')}`);
      continue;
    }
    if (cmd.startsWith('history')) { const n = +(cmd.split(/\s+/)[1] || 20); console.log(log.slice(-n).map(l => l.cmd).join('\n') || '（还没有命令）'); continue; }
  }
  if (last && /^(tip|status|history)/.test(last.cmd)) process.exit(0);
  const s = screen(ctx);
  const msgs = [...(last ? last.confirms.map(c => `（确认：${c} → 是）`) : []), ...(last ? last.toasts : [])];
  if (msgs.length) console.log(`【提示】${msgs.join(' ｜ ')}\n`);
  console.log(s.text);
  const over = vm.runInContext('S && S.over', ctx);
  if (!over && capped()) console.log(`\n【测试上限】已撑过第 ${meta.cap} 日，测试到此为止：停手，写汇报`);
  if (over) console.log(`\n【结局】${over.title}：${stripTags(over.text)}\n（这一局结束了，第 ${vm.runInContext('S.day', ctx)} 日）`);
} catch (e) {
  console.error(`✗ ${e.message}`); if (process.env.PLAY_DEBUG) console.error(e.stack);
  process.exit(1);
}
