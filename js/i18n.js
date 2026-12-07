// 中英切换：游戏逻辑与存档一律是中文，画到页面上时才译成英文。
// 词典 js/i18n/en.js（中文 → 英文）由 tools/i18n/i18n.mjs 从源码里取句子、对账；模板里的 ${…} 记作 {0}、{1}……，
// 行内标签（b、span、img……）在页面上也当作占位，整句一起译，英文语序可以和中文不同。
// 默认语言：上回选过的为准；没选过就看浏览器的首选语言，中文用中文，别的一律英文。网址加 ?lang=en / ?lang=zh 也可指定
'use strict';

const I18N = (() => {
  const KEY = 'dangpu.lang';
  const CJK = /[\u3400-\u9FFF\uF900-\uFAFF]/;
  const MARK = /[\uE000-\uE3FF]/;
  const INLINE = new Set(['B', 'I', 'EM', 'STRONG', 'SMALL', 'SPAN', 'IMG', 'A', 'U', 'SUP', 'SUB', 'KBD', 'CODE', 'MARK', 'ABBR']);
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);   // svg 里的 <text>（收场的蛛网图）也译
  const ATTRS = ['title', 'alt', 'placeholder', 'aria-label', 'data-tip'];
  const hasDOM = typeof document !== 'undefined' && typeof Element !== 'undefined' && typeof MutationObserver !== 'undefined';

  function detect() {
    try {
      const q = hasDOM && /[?&]lang=(en|zh)\b/.exec(location.search);
      if (q) { localStorage.setItem(KEY, q[1]); return q[1]; }
      const saved = localStorage.getItem(KEY);
      if (saved === 'en' || saved === 'zh') return saved;
    } catch (e) { /* 无 localStorage */ }
    const langs = typeof navigator !== 'undefined' ? (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) : [];
    if (!langs.length || !langs[0]) return 'zh';
    return /^zh\b/i.test(langs[0]) ? 'zh' : 'en';
  }

  const I = { lang: hasDOM ? detect() : 'zh' };
  I.on = I.lang === 'en';
  const dict = () => (typeof I18N_EN !== 'undefined' ? I18N_EN : null);
  const names = () => (typeof I18N_EN_NAMES !== 'undefined' ? I18N_EN_NAMES : {});

  // ───────────── 查词：整句 → 带占位的句式 → 拆句 → 按词头切 → 人名 ─────────────

  let D = null, ANCHORS = null, TRIE = null;
  const MEMO = new Map();
  const HOLE = /\{(\d+|[a-zA-Z]\w*)\}/g, HOLE1 = /\{(\d+|[a-zA-Z]\w*)\}/;
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // D：词典加上别名；ANCHORS：带占位的句式，按最长一段字面的头一个字分组；TRIE：没有占位的句子，按头一个字分组
  function prepare() {
    D = Object.assign({}, dict());
    // 以标点开头的片段（“，今夜鬼市开张”“·偏门”）：拆句时标点会留在前一段，另记一条去掉标点的
    for (const [k, v] of Object.entries(D)) {
      const m = /^[，、；：·]\s*/.exec(k);
      const bare = m && k.slice(m[0].length);
      if (bare && D[bare] == null) D[bare] = v.replace(/^[\s,;:·—-]+/, '');
    }
    ANCHORS = new Map(); TRIE = new Map();
    for (const [k, v] of Object.entries(D)) {
      if (!HOLE1.test(k)) {
        if (k.length >= 2) { const c = k[0]; if (!TRIE.has(c)) TRIE.set(c, []); TRIE.get(c).push(k); }
        continue;
      }
      // 占位：{0}、{1}……，或 voice() 里的 {item}、{ask} 这类具名占位
      const lits = k.split(/\{(?:\d+|[a-zA-Z]\w*)\}/), order = [...k.matchAll(HOLE)].map(m => m[1]);
      const lit = lits.join('');
      if (!CJK.test(lit)) continue;
      const re = new RegExp(`^${lits.map(escRe).join('([\\s\\S]*?)')}$`);
      const anchor = lits.reduce((x, y) => (y.length > x.length ? y : x), '');
      // 按这段字面的头一个字分组：查一句时只看句中出现过的字领头的
      const c = anchor[0];
      if (!ANCHORS.has(c)) ANCHORS.set(c, []);
      ANCHORS.get(c).push({ anchor, re, order, v, len: lit.length, holes: order.length });
    }
    for (const l of TRIE.values()) l.sort((x, y) => y.length - x.length);
  }

  // 占位记号与 {n} 互换
  function toKey(s) {
    const marks = [];
    const k = s.replace(/[\uE000-\uE3FF]/g, ch => { let n = marks.indexOf(ch); if (n < 0) { n = marks.length; marks.push(ch); } return `{${n}}`; });
    return { k, marks };
  }

  const PUNC = { '，': ', ', '。': '. ', '！': '! ', '？': '? ', '；': '; ', '：': ': ', '、': ', ', '（': ' (', '）': ') ',
    '“': '"', '”': '"', '‘': "'", '’': "'", '「': '"', '」': '"', '『': '"', '』': '"', '《': '', '》': '', '——': ' — ', '—': '—', '…': '…', '～': '~', '·': '·' };
  const tidy = s => s.replace(/\s+([,.!?;:)])/g, '$1').replace(/([a-z][.!?;,])(?=[A-Z])/g, '$1 ').replace(/\(\s+/g, '(').replace(/ {2,}/g, ' ');

  // 拼接英文片段：中间该有空格就补一个
  function join(parts) {
    let out = '';
    for (const p of parts) {
      if (!p) continue;
      const openQuote = /"$/.test(out) && (out.match(/"/g) || []).length % 2 === 1;
      if (out && !openQuote && /[\w.,!?;:)"'\uE000-\uE3FF]$/.test(out) && /^[\w("+−×\uE000-\uE3FF]/.test(p)) out += ' ';
      out += p;
    }
    return out;
  }

  // 整句或句式能译通就返回英文，否则 null
  function whole(s) {
    const d = D;
    if (d[s] != null) return d[s];
    const { k, marks } = toKey(s);
    if (marks.length && d[k] != null) return d[k].replace(/\{(\d+)\}/g, (m, n) => marks[+n] || '');
    if (--budget < 0) { cut++; return null; }
    const cands = [];
    for (const c of new Set(s)) for (const p of ANCHORS.get(c) || []) if (p.len <= s.length && s.includes(p.anchor)) cands.push(p);
    cands.sort((a, b) => b.len - a.len || a.holes - b.holes);   // 字面长的先试；一样长的，占位少的先试（免得空着的占位抢了先）
    for (const p of cands) {
      const m = p.re.exec(s);
      if (!m) continue;
      const caps = [];
      let ok = true;
      for (let i = 1; i < m.length && ok; i++) {
        const c = m[i];
        const t = NUMERAL.test(c) ? cnNum(c) : CJK.test(c) ? full(c) : c.replace(/[，。！？；：、（）“”‘’「」]/g, x => PUNC[x].trim() ? PUNC[x] : x);
        if (t == null) ok = false; else caps[p.order[i - 1]] = PRON[c] ? PRON[c] : t;
      }
      if (!ok) continue;
      const out = p.v.replace(HOLE, (x, n, at) => {
        const c = caps[n];
        if (c == null) return '';
        if (!Array.isArray(c)) return c;
        // 代词：后面跟 's 是“他的”；前面紧挨着一个词（不是 and、that 这类连词）是宾语；别的是主语
        const before = p.v.slice(0, at), after = p.v.slice(at + x.length);
        if (/^'s\b/.test(after)) return c[2];
        const w = /([A-Za-z]+)\W*$/.exec(before);
        return w && !/[.!?:;"]\s*$/.test(before) && !SUBJ_AFTER.has(w[1].toLowerCase()) ? c[1] : c[0];
      }).replace(/\b(his|her)'s\b/g, '$1');
      return out;
    }
    return null;
  }

  // 中文数字 → 阿拉伯数字（三百一 → 301，二十三 → 23，两 → 2）：拼进句子里的数目
  const DIGIT = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  function cnNum(s) {
    let total = 0, cur = 0;
    for (const ch of s) {
      if (ch in DIGIT) cur = DIGIT[ch];
      else { total += (cur || 1) * { 十: 10, 百: 100, 千: 1000 }[ch]; cur = 0; }
    }
    return String(total + cur);
  }
  const NUMERAL = /^[零一二两三四五六七八九十百千]+$/;
  // 他 / 她 在英文里随位置变：主语、宾语、所有格
  const PRON = { 他: ['he', 'him', 'his'], 她: ['she', 'her', 'her'] };
  const SUBJ_AFTER = new Set(['and', 'but', 'or', 'so', 'that', 'when', 'if', 'because', 'while', 'until', 'before', 'after', 'as', 'though', 'unless', 'then', 'where', 'whether', 'since', 'once', 'what', 'how', 'why']);
  const SWAP = [['老娘', '老子'], ['当家的', '婆娘'], ['本小姐', '本少爷', 1], ['本小姐', '本公子', 1], ['本大爷', '本姑娘']];
  const WRAP = { '“': ['”', '"', '"'], '「': ['」', '"', '"'], '『': ['』', '"', '"'], '‘': ['’', "'", "'"], '（': ['）', '(', ')'], '(': [')', '(', ')'] };
  const MEASURE = { 份: ['portion', 'portions'], 件: ['piece', 'pieces'], 样: ['kind', 'kinds'], 次: ['time', 'times'], 日: ['day', 'days'], 天: ['day', 'days'], 瓶: ['bottle', 'bottles'] };

  // 人名：随机生成的“姓 + 名”（people.js genName）。I18N_EN_NAMES 按派系分：姓留拼音，名换成英文，写作“名 姓”；
  // 名里带 {s} 的是句式（三 → Third {s}）。同一个姓在两个派系都有（白），按名字落在哪个派系的名单里定
  function nameOf(s) {
    for (const { sur = {}, given = {} } of Object.values(names())) {
      for (let i = 1; i < s.length && i <= 2; i++) {
        const a = sur[s.slice(0, i)], b = given[s.slice(i)];
        if (a && b) return b.includes('{s}') ? b.replace('{s}', a) : `${b} ${a}`;
      }
    }
    return null;
  }

  // 译得通（不剩中文）才返回
  function full(s) {
    const r = tr(s);
    return CJK.test(r) ? null : r;
  }

  // 尽量译：译不通的片段原样留着
  // 记下译过的。译法与从哪儿查进来无关，记下的结果处处通用；只有查到一半没了余量、或绕回自己时放弃的不记。
  // 不会没完没了：句式的占位、拆开的每段都比原句短
  let cut = 0;
  const BUSY = new Set();
  function tr(s) {
    if (!CJK.test(s)) return s;
    if (MEMO.has(s)) return MEMO.get(s);
    if (BUSY.has(s)) { cut++; return s; }
    BUSY.add(s);
    const c0 = cut, r = translate(s);
    BUSY.delete(s);
    if (cut === c0) MEMO.set(s, r);
    return r;
  }

  function translate(s) {
    const lead = /^\s*/.exec(s)[0], trail = /\s*$/.exec(s)[0];
    const core = s.slice(lead.length, s.length - trail.length);
    if (core !== s) return lead + tr(core) + trail;
    let r = whole(s);
    if (r != null) return r;
    if (/她/.test(s) && !/他/.test(s)) {
      r = whole(s.replace(/她/g, '他'));
      if (r != null) return r.replace(/\b(he|He|him|his|His|himself)\b/g, w => ({ he: 'she', He: 'She', him: 'her', his: 'her', His: 'Her', himself: 'herself' })[w]);
    }
    if ((r = swapped(s)) != null) return r;
    // 去掉了句号拼进来的（“…灵材价贱”）：补上句号再查
    if (!/[。！？；，、）”」]$/.test(s) && (r = whole(`${s}。`)) != null) return r.replace(/\.$/, '');
    if ((r = nameOf(s))) return r;
    // 数目加量词：“三份”“一件”“3 件”
    const mq = /^([零一二两三四五六七八九十百千]+|\d+)\s*([份件样位次日天个只颗枚瓶块])$/.exec(s);
    if (mq) { const n = /\d/.test(mq[1]) ? mq[1] : cnNum(mq[1]), u = MEASURE[mq[2]]; return u ? `${n} ${n === '1' ? u[0] : u[1]}` : n; }
    // 《书名》：英文不加书名号；引号、括号里的一句：里头的译好再包上
    if (/^《[^《》]+》$/.test(s)) return tr(s.slice(1, -1));
    const wrap = WRAP[s[0]];
    if (wrap && s.endsWith(wrap[0]) && s.length > 2 && !s.slice(1, -1).includes(s[0])) {
      const inner = full(s.slice(1, -1));
      if (inner != null) return wrap[1] + inner + wrap[2];
    }
    // 句尾的标点另换
    const tp = /^([\s\S]*?[^，。！？；：、])([，。！？；：、]+)$/.exec(s);
    if (tp) { const body = full(tp[1]); if (body != null) return tidy(body + [...tp[2]].map(c => PUNC[c]).join('')).trimEnd(); }
    // 前后挂着数目（“魔宗人脉 +3”“0 · 未搭上线”）：数目原样，中间的译
    const num = /^([+\-−]?\d[\d.,%]*\s*)?([\s\S]*?[\u3400-\u9FFF][\s\S]*?)(\s*[+\-−×]?\d[\d.,%]*)?$/.exec(s);
    if (num && (num[1] || num[3])) { const mid = full(num[2]); if (mid != null) return join([(num[1] || '').trim(), mid, (num[3] || '').trim()]); }
    // 头尾挂着行内标签（“<b>仁心 40</b> · 善名 11…”）：标签连同分隔符原样，中间的译
    const edge = /^((?:[\uE000-\uE3FF][\s·:：]*)+)?([\s\S]*?)((?:[\s·:：]*[\uE000-\uE3FF])+)?$/.exec(s);
    if (edge && (edge[1] || edge[3]) && CJK.test(edge[2])) {
      const mid = full(edge[2]);
      if (mid != null) return punc(edge[1] || '') + mid + punc(edge[3] || '');
    }
    // 拆：行 → 句 → 分句 → 词头
    if (s.includes('\n')) return s.split('\n').map(l => tr(l)).join('\n');
    // 先按句拆；有的句式跨了句号（“…败露了：…。要赔 {2} 灵石”后面又拼了半句），按句拆拼不回来，就再按分句拆一遍，取剩中文少的
    const sents = cutBy(s, /[^。！？!?…]*[。！？!?…]+[」”’）)]*|[^。！？!?…]+/g);
    if (sents) {
      const a = greedy(sents);
      if (!CJK.test(a)) return a;
      const clauses = cutBy(s, /[^，；：、—。！？!?…]*[，；：、—。！？!?…]+[」”’）)]*|[^，；：、—。！？!?…]+/g);
      const b = clauses && clauses.length > sents.length ? greedy(clauses) : a;
      return residue(b) < residue(a) ? b : a;
    }
    for (const re of [/[^，；：、—]*[，；：、—]+|[^，；：、—]+/g, /[^（(]+|[（(][^）)]*[）)]|[（(]/g, /[^·]+|·\s*/g, /\s*\S+\s*/g]) {
      const bits = cutBy(s, re);
      if (bits) return greedy(bits);
    }
    const bits = s.split(/([\uE000-\uE3FF]+)/).filter(Boolean);
    if (bits.length > 1) return join(bits.map(b => (MARK.test(b) ? b : tr(b))));
    return byPrefix(s);
  }

  // 按 re 切成几段：切得开（多于一段）、一个字也没丢才算
  const cutBy = (s, re) => { const bits = s.match(re); return bits && bits.length > 1 && bits.join('') === s ? bits : null; };
  const residue = s => (s.match(/[\u3400-\u9FFF]/g) || []).length;

  // 自称随性别换过的（people.js speechAs：老子 → 老娘……）：换回来查
  function swapped(s) {
    for (const [a, b, lady] of SWAP) {
      if (!s.includes(a)) continue;
      const r = whole(s.split(a).join(b));
      if (r != null) return lady ? r.replace(/young master/g, 'young lady').replace(/Young Master/g, 'Young Lady') : r;
    }
    return null;
  }

  // 几段并起来的：只认整句或句式（句尾标点可另换），不再往下拆——层层拆开会指数爆炸
  const WHOLE = new Map();
  function asWhole(s) {
    if (WHOLE.has(s)) return WHOLE.get(s);
    const c0 = cut, r = asWhole1(s);
    if (cut === c0) WHOLE.set(s, r);
    return r;
  }
  function asWhole1(s) {
    const lead = /^\s*/.exec(s)[0], trail = /\s*$/.exec(s)[0], core = s.slice(lead.length, s.length - trail.length);
    let r = whole(core);
    if (r == null) r = swapped(core);
    if (r == null) {
      const tp = /^([\s\S]*?[^，。！？；：、—])([，。！？；：、—]+)$/.exec(core);
      const b = tp ? tp[1] : core, p = tp ? tp[2] : '';
      // 句尾标点另换；数据里去掉了句号拼进来的，补上句号再查
      let body = tp ? whole(b) ?? swapped(b) : null;
      if (body == null && !/[。！？]$/.test(b)) { body = whole(`${b}。`); if (body != null) body = body.replace(/\.$/, ''); }
      if (body != null) r = tidy(body + [...p].map(c => PUNC[c] ?? c).join('')).trimEnd();
    }
    return r != null && !CJK.test(r) ? lead + r + trail : null;
  }

  // 一小段两头各是一句（“朱砂等 5 件货” = 货名 + “等 {0} 件货”；“张九的同乡” + “摸清了是谁告的密，夜里寻上门来”）：找个切口，两边都译得通
  function split2(s) {
    if (s.length > 60) return null;
    for (let k = s.length - 1; k > 0 && budget > 0; k--) {
      const b = asWhole(s.slice(k));
      if (b == null) continue;
      const a = asWhole(s.slice(0, k)) ?? nameOf(s.slice(0, k));
      if (a != null) return join([a, b]);
    }
    return null;
  }

  // 几段相连的，能并成一句的尽量并着译
  function greedy(bits) {
    const out = [];
    for (let i = 0; i < bits.length;) {
      let j = bits.length, r = null;
      for (; j > i + 1; j--) {
        if (budget <= 0) { j = i + 1; break; }   // 查不动了：只译这一段，一个字也不能丢
        const span = bits.slice(i, j).join('');
        if ((r = asWhole(span) ?? split2(span)) != null) break;
      }
      if (j === i + 1) {
        const b = bits[i];
        r = full(b) ?? split2(b);
        if (r == null) {
          // 末尾的标点单独换
          const m = /^([\s\S]*?)([，。！？；：、—…」”’）)]*)$/.exec(b);
          const body = m[1] ? tr(m[1]) : '';
          r = body + [...m[2]].map(c => PUNC[c] != null ? PUNC[c] : c).join('');
        }
      }
      out.push(r);
      i = j;
    }
    return tidy(join(out)).trim();
  }

  // 按最长的已知词头一段段切
  function byPrefix(s) {
    const out = [];
    let i = 0, raw = '';
    while (i < s.length) {
      const l = TRIE.get(s[i]);
      let hit = null;
      if (l) for (const k of l) if (s.startsWith(k, i)) { hit = k; break; }
      if (!hit) {
        const n = nameAt(s, i);
        if (n) { if (raw) { out.push(punc(raw)); raw = ''; } out.push(n.en); i += n.len; continue; }
        raw += s[i++]; continue;
      }
      if (raw) { out.push(punc(raw)); raw = ''; }
      out.push(D[hit]);
      i += hit.length;
    }
    if (raw) out.push(punc(raw));
    return tidy(join(out));
  }
  const punc = s => (CJK.test(s) ? s : [...s].map(c => PUNC[c] != null ? PUNC[c] : c).join(''));
  function nameAt(s, i) {
    for (let a = Math.min(s.length, i + 4); a > i + 1; a--) { const n = nameOf(s.slice(i, a)); if (n) return { en: n, len: a - i }; }
    return null;
  }

  // 每译一句最多查这么多次句式：拼得再怪也不能卡住页面，查不完的片段留中文
  const BUDGET = 12000;
  let budget = BUDGET;
  I.tx = s => {
    if (!I.on || s == null || !dict()) return s;
    s = String(s);
    if (!CJK.test(s)) return s;
    if (!D) prepare();
    budget = BUDGET;
    // 句首是代词（他 / 她 → he / she）：大写；“1 days”“1 spirit stones”：单数
    return tr(s).replace(/^(\s*["(]?)(he|she|his|her|him)\b/, (m, a, w) => a + w[0].toUpperCase() + w.slice(1))
      .replace(/(^|[^\d.,])1 (spirit stone|[a-z]{2,}[^s\W])s\b/g, '$11 $2');
  };

  // ───────────── 页面：画出来就译 ─────────────

  const ORIG = hasDOM ? new WeakMap() : null;   // 节点 → 原来的中文（切回中文时还原写死在页面上的字）

  function txAttrs(el) {
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v && CJK.test(v)) { const t = I.tx(v); if (t !== v) { rememberOrig(el, a, v); el.setAttribute(a, t); } }
    }
  }
  const DONE = hasDOM ? new WeakMap() : null;   // 文字节点 → 我们写进去的译文：再碰到原样的就不再译，免得反复改来改去
  function setText(n, t) { if (t !== n.data) { rememberOrig(n, 'text', n.data); n.data = t; } DONE.set(n, t); }
  const fresh = n => CJK.test(n.data) && DONE.get(n) !== n.data;
  function rememberOrig(node, what, v) {
    let o = ORIG.get(node);
    if (!o) ORIG.set(node, (o = {}));
    if (!(what in o)) o[what] = v;
  }

  // 一个元素：直属的文字连同行内标签当一句译，再往里走
  function txEl(el) {
    if (SKIP.has(el.tagName) || el.getAttribute('translate') === 'no') return;
    if (el.attributes && el.attributes.length) txAttrs(el);
    let run = [];
    const flush = () => { if (run.length) txRun(el, run); run = []; };
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) run.push(n);
      else if (n.nodeType === 1 && INLINE.has(n.tagName)) run.push(n);
      else flush();
    }
    flush();
    for (const n of el.children) txEl(n);
  }

  function txRun(el, run) {
    if (!run.some(n => n.nodeType === 3 && fresh(n))) return;
    const els = run.filter(n => n.nodeType === 1);
    if (!els.length) {
      for (const n of run) if (fresh(n)) setText(n, I.tx(n.data));
      return;
    }
    // 拼出句子：相邻的行内标签（中间只有空白）并成一个占位
    const groups = [];
    let sk = '', cur = null;
    for (const n of run) {
      if (n.nodeType === 1 || (cur && !n.data.trim())) {
        if (!cur) { cur = []; groups.push(cur); sk += String.fromCharCode(0xE000 + groups.length - 1); }
        cur.push(n);
        continue;
      }
      // 并进占位的空白要还给句子
      if (cur) { while (cur.length && cur[cur.length - 1].nodeType === 3) { const w = cur.pop(); sk = sk.slice(0, -1) + w.data + sk.slice(-1); } }
      cur = null;
      sk += n.data;
    }
    const t = I.tx(sk);
    const ok = t !== sk && groups.every((g, i) => t.split(String.fromCharCode(0xE000 + i)).length === 2);
    if (!ok) {
      for (const n of run) if (n.nodeType === 3 && fresh(n)) setText(n, I.tx(n.data));
      return;
    }
    // 按英文语序重排：文字换新，行内标签原样挪过去（事件、data-act 都还在）
    const anchor = run[run.length - 1].nextSibling;
    for (const n of run) if (n.nodeType === 3 || !groups.some(g => g.includes(n))) n.remove();
    for (const g of groups) for (const n of g) n.remove();
    for (const bit of t.split(/([\uE000-\uE3FF])/)) {
      if (!bit) continue;
      const g = MARK.test(bit) ? groups[bit.charCodeAt(0) - 0xE000] : null;
      if (g) g.forEach(n => el.insertBefore(n, anchor));
      else { const n = document.createTextNode(bit); DONE.set(n, bit); el.insertBefore(n, anchor); }
    }
  }

  I.apply = root => { if (I.on && dict() && root && root.nodeType === 1) txEl(root); };

  // 切回中文：还原写死在页面上的字（动态画的会整个重画）
  function restore(root) {
    const o = ORIG.get(root);
    if (o) for (const [k, v] of Object.entries(o)) { if (k === 'text') root.data = v; else root.setAttribute(k, v); }
    ORIG.delete(root);
    for (const n of root.childNodes || []) restore(n);
  }

  // 英文时：innerHTML、insertAdjacentHTML 写进去马上译（量尺寸、排版都在写完之后紧接着做）；别的写法由 MutationObserver 兜底
  if (hasDOM) {
    const ih = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    Object.defineProperty(Element.prototype, 'innerHTML', {
      configurable: true, enumerable: ih.enumerable, get: ih.get,
      set(v) { ih.set.call(this, v); if (I.on) I.apply(this); },
    });
    const iah = Element.prototype.insertAdjacentHTML;
    Element.prototype.insertAdjacentHTML = function (pos, html) {
      iah.call(this, pos, html);
      if (I.on) I.apply(pos === 'beforebegin' || pos === 'afterend' ? this.parentElement : this);
    };
    const conf = window.confirm.bind(window), al = window.alert.bind(window);
    window.confirm = m => conf(I.tx(m));
    window.alert = m => al(I.tx(m));
    new MutationObserver(recs => {
      if (!I.on) return;
      const todo = new Set();
      for (const r of recs) {
        const t = r.type === 'characterData' ? r.target.parentElement : r.target;
        if (t && t.nodeType === 1) todo.add(t);
      }
      todo.forEach(el => el.isConnected && I.apply(el));
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    if (I.on && !dict()) document.write('<script src="js/i18n/en.js"><\/script>');
    const setDoc = () => {
      document.documentElement.lang = I.on ? 'en' : 'zh-CN';
      document.title = I.on ? 'Demon Sect Pawnshop: Of Dubious Origin' : '魔门当铺·来路不明';
    };
    setDoc();
    window.addEventListener('DOMContentLoaded', () => { setDoc(); I.apply(document.body); });

    // 换语言：存下选择，词典没载就先载，再让界面重画
    I.set = (lang, after) => {
      try { localStorage.setItem(KEY, lang); } catch (e) { /* 无 localStorage */ }
      const go = () => {
        I.lang = lang; I.on = lang === 'en';
        setDoc();
        if (I.on) I.apply(document.body); else restore(document.body);
        if (after) after();
      };
      if (lang === 'en' && !dict()) {
        const s = document.createElement('script');
        s.src = 'js/i18n/en.js';
        s.onload = go;
        document.head.appendChild(s);
      } else go();
    };
  }
  return I;
})();
const tx = I18N.tx;
