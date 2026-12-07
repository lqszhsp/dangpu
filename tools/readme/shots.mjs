#!/usr/bin/env node
// GitHub 介绍页里的游戏截图：用真浏览器（无界面 Firefox，经 geckodriver）打开游戏，摆好场面截下来，出到 docs/readme/。
// 默认只出英文版 <名>.en.webp（给英文首页 README.md）；中文页 README.zh-CN.md 用的 <名>.webp 是一局真玩出来的截图，要重拍加 --zh。
//   node tools/readme/shots.mjs                 全部英文版
//   node tools/readme/shots.mjs counter_wide    只拍其中几张（title counter_wide counter_tall appraise_tall ending ending_profile）
//   node tools/readme/shots.mjs --zh            中文版也重拍
// 场面用固定的随机数种子摆出来，中英两版、每回重拍都是同一个场面。要 geckodriver 与 Firefox（DANGPU_FIREFOX 可指定）
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import net from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import { GAME } from '../lib/headless.mjs';

const OUT = path.join(GAME, 'docs/readme');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };

// 每张：画面尺寸与摆场面的脚本（在页面里跑，能用游戏的全部全局；返回 'show:<选择器>' 就把弹窗滚到那一块，离窗顶留一截再拍）
const SEED = `{ let a = 20261122; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }`;
// 开一局、开门，请客进门，直到来了一位合意的卖家
const SELLER = want => `${SEED}
  localStorage.removeItem(SAVE_KEY);
  newGame('normal', 'apprentice'); enterGame(); closeModal();
  openShop(); closeModal();
  for (let i = 0; i < 400; i++) {
    if (!S.queue.length) { S.queue.push(genCustomer()); }
    const c = nextCustomer();
    if (c && (${want})(c)) break;
  }
  if (LAYOUT === 'tall') tab = 'store';   // 竖屏谈买卖时摊开库房，和点店门请客进来时一样
  renderAll();
  if (LAYOUT === 'tall') raise('counter');   // 柜台压在库房上面`;
const GOODS = c => c.kind === 'sell' && !c.refuse && goodsOf().length >= 2 && c.faction === 'xian';
const MIRROR = c => c.kind === 'sell' && !c.refuse && goodsOf().some(it => it.id === 'bronze_mirror');
// 结局：一局三十多天、做过不少买卖的掌柜，买下铺契
const ENDING = `${SEED}
  localStorage.removeItem(SAVE_KEY);
  newGame('normal', 'apprentice'); enterGame(); closeModal();
  Object.assign(S.stats, { sales: 96, income: 15800, appraisals: 14, inspections: 5, kills: 1, made: 14, honest: 9, lies: 23, cruel: 1, hot: 9, heatMax: 62,
    bestSale: { name: '青铜古镜', price: 1480, day: 27 } });
  S.stats.acts = Object.assign(S.stats.acts || {}, { appraise: 26, dig: 14, haggle: 60, inspect: 0 });
  S.day = 34; S.virtue = -18;
  S.stats.days = Array.from({ length: 33 }, (_, i) => ({ day: i + 1, stones: Math.round(320 + 8850 * Math.pow(i / 32, 1.6) * (1 + 0.06 * Math.sin(i))) }));
  S.stones = deedPrice() + 900;   // 买下铺契后还剩 900，过户时一并刮走
  buyDeed(); closeModal(); showEnding();`;

const SHOTS = {
  title: { w: 1280, h: 814, run: 'showTitle();' },
  counter_wide: { w: 1280, h: 860, run: SELLER(GOODS) },
  counter_tall: { w: 500, h: 960, run: SELLER(GOODS) },
  appraise_tall: { w: 500, h: 960, run: SELLER(MIRROR) + `\n  const it = goodsOf().find(x => x.id === 'bronze_mirror'); openAppraise('sell', it.uid);` },
  ending: { w: 1280, h: 860, run: ENDING },
  ending_profile: { w: 1280, h: 860, run: ENDING + `\n  return 'show:.pf-sec';` },
};

// ───────────── 浏览器 ─────────────

const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const wait = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(GAME, url === '/' ? 'index.html' : url);
    if (!file.startsWith(GAME) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

async function driver() {
  const port = await freePort();
  const gd = spawn('geckodriver', ['--port', String(port)], { stdio: 'ignore', detached: true });
  const base = `http://127.0.0.1:${port}`;
  const call = async (method, p, body) => {
    const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json();
    if (j.value && j.value.error) throw new Error(`${j.value.error}: ${j.value.message}`);
    return j.value;
  };
  for (let i = 0; i < 50; i++) { try { await call('GET', '/status'); break; } catch (e) { await wait(200); } }
  const firefox = process.env.DANGPU_FIREFOX;
  const v = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox',
    'moz:firefoxOptions': { args: ['-headless'], ...(firefox ? { binary: firefox } : {}) } } } });
  const sid = `/session/${v.sessionId}`;
  return {
    go: url => call('POST', `${sid}/url`, { url }),
    js: (script, ...args) => call('POST', `${sid}/execute/sync`, { script, args }),
    rect: (width, height) => call('POST', `${sid}/window/rect`, { width, height }),
    shot: async () => Buffer.from(await call('GET', `${sid}/screenshot`), 'base64'),
    quit: async () => { try { await call('DELETE', sid); } catch (e) { /* 已关 */ } try { process.kill(-gd.pid, 'SIGTERM'); } catch (e) { /* 已退出 */ } },
  };
}

// 把画面（不含窗框）调到正好 w×h
async function viewport(b, w, h) {
  await b.rect(w, h);
  for (let i = 0; i < 3; i++) {
    const [iw, ih] = await b.js('return [innerWidth, innerHeight]');
    if (iw === w && ih === h) return;
    const [ow, oh] = await b.js('return [outerWidth, outerHeight]');
    await b.rect(ow + w - iw, oh + h - ih);
    await wait(200);
  }
}

// ───────────── 拍 ─────────────

const args = process.argv.slice(2);
const langs = args.includes('--zh') ? ['en', 'zh'] : ['en'];
const pick = args.filter(a => !a.startsWith('--'));
const bad = pick.filter(k => !SHOTS[k]);
if (bad.length) { console.error(`没有这张：${bad.join(' ')}（可选 ${Object.keys(SHOTS).join(' ')}）`); process.exit(1); }

const server = await serve();
const site = `http://127.0.0.1:${server.address().port}/`;
const b = await driver();
let fail = 0;
try {
  for (const lang of langs) {
    for (const [name, s] of Object.entries(SHOTS)) {
      if (pick.length && !pick.includes(name)) continue;
      await viewport(b, s.w, s.h);
      await b.go(`${site}?lang=${lang}`);
      await b.js('return new Promise(r => document.readyState === "complete" ? r() : addEventListener("load", r))');
      // 摆场面的脚本放进页面里真的跑：WebDriver 的脚本看不见页面里 const、let 声明的全局（S、SAVE_KEY……）
      const r = await b.js(`const sc = document.createElement('script');
        window.__shot = 'error:摆场面的脚本没跑起来（语法错？）';
        sc.textContent = 'window.__shot = (() => { try {\\n' + arguments[0] + '\\n; return "ok"; } catch (e) { return "error:" + e.message; } })();';
        document.body.appendChild(sc); sc.remove(); return window.__shot;`, s.run);
      if (String(r).startsWith('error:')) { console.error(`✗ ${name}（${lang}）摆不出来：${r.slice(6)}`); fail++; continue; }
      // 等图片都加载、来客走进门的动画走完
      await b.js('return Promise.all([...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; })))');
      await wait(1800);
      // 结局图的高度要等图片加载完才定，滚动放到最后
      if (String(r).startsWith('show:')) await b.js(`const m = document.querySelector('.modal'), e = document.querySelector(arguments[0]);
        if (m && e) m.scrollTop = e.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 230;`, r.slice(5));
      await wait(300);
      const cjk = lang === 'en' ? await b.js(`const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { const el = n.parentElement; if (el && el.offsetParent !== null && !el.closest('[translate=no]') && /[\\u3400-\\u9fff]/.test(n.data)) out.push(n.data.trim()); } return out;`) : [];
      const png = path.join(OUT, `.${name}.png`), file = path.join(OUT, `${name}${lang === 'en' ? '.en' : ''}.webp`);
      fs.writeFileSync(png, await b.shot());
      const py = spawnSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], "WEBP", quality=86, method=6)', png, file], { encoding: 'utf8' });
      fs.rmSync(png);
      if (py.status) { console.error(`✗ ${name}（${lang}）存不了 webp：${py.stderr}`); fail++; continue; }
      console.log(`${cjk.length ? '!' : '✓'} ${path.relative(GAME, file)} ${s.w}×${s.h}${cjk.length ? `　画面上还有中文：${cjk.slice(0, 4).join(' / ')}` : ''}`);
      if (cjk.length) fail++;
    }
  }
} finally {
  await b.quit();
  server.close();
}
process.exit(fail ? 1 : 0);
