// 攻略的数据层：[[类型:id]] 的名称、反向对账的清单、{{ T.xxx() }} 生成的表格。
// 只从游戏的全局里读，或者在新开的一局里实际跑一遍（开一炉、过一夜），不抄数字。
//   REFS[类型](G, id)   → 正式名称；不存在返回 null
//   COVER[类型](G)      → 这一类在代码里的全部 id：攻略必须一一提到，代码新增了攻略就对不上
//   tables(h)           → T.xxx(...) 返回 markdown；每列出一个东西就 h.mark(类型, id)，算作攻略提到了它
// 中英两版：h.lang 为 'en' 时，表里自己拼的话用 L(中文, 英文) 的英文；从游戏里取来的名称、说明经 h.tx 查 tools/guide/en.json 换成英文

const by = (arr, k = 'id') => Object.fromEntries(arr.map(x => [x[k], x]));
const n2 = v => Math.round(v * 100) / 100;

export const REFS = {
  item: (G, id) => G.ITEMS[id] ? G.ITEMS[id].name : null,
  machine: (G, id) => G.MACHINES[id] ? G.MACHINES[id].name : null,
  cond: (G, id) => G.CONDS[id] ? G.CONDS[id].name : (G.DERIVED[id] ? G.DERIVED[id].name : null),
  start: (G, id) => (by(G.STARTS)[id] || {}).name || null,
  diff: (G, id) => (by(G.DIFFICULTIES)[id] || {}).name || null,
  loc: (G, id) => (by(G.LOCATIONS)[id] || {}).name || null,
  upgrade: (G, id) => (by(G.UPGRADES)[id] || {}).name || null,
  tech: (G, id) => G.TECHS[id] ? G.TECHS[id].name : null,
  char: (G, id) => G.CAST[id] ? G.CAST[id].name : (G.STORIES[id] && G.STORIES[id].person ? G.STORIES[id].person.name : null),
  healer: (G, id) => G.CAST[id] && G.CAST[id].healer ? G.CAST[id].name : null,
  faction: (G, id) => G.FACTIONS[id] ? G.FACTIONS[id].name : null,
  clique: (G, id) => G.CLIQUES[id] ? G.CLIQUES[id].name : null,
  dealer: (G, id) => G.DEALERS[id] ? G.DEALERS[id].name : null,
  lace: (G, id) => G.LACE[id] ? G.LACE[id].name : null,
  lever: (G, id) => G.LEVERS[id] ? G.LEVERS[id].name : null,
  cat: (G, id) => G.CATS[id] || null,
  realm: (G, i) => G.REALMS[+i] ? G.REALMS[+i].name : null,
  war: (G, i) => G.WAR_STAGES[+i] ? G.WAR_STAGES[+i].name : null,
  action: (G, id) => G.ACTION_NAME[id] || null,
  sin: (G, id) => G.SINS[id] ? G.SINS[id].name : null,
};

// 代码里有、攻略就必须写到的
export const COVER = {
  start: G => G.STARTS.map(s => s.id),
  diff: G => G.DIFFICULTIES.map(d => d.id),
  machine: G => Object.keys(G.MACHINES),
  loc: G => G.LOCATIONS.map(l => l.id),
  upgrade: G => G.UPGRADES.map(u => u.id),
  tech: G => Object.keys(G.TECHS),
  cond: G => Object.keys(G.CONDS),
  healer: G => Object.keys(G.CAST).filter(k => G.CAST[k].healer),
  char: G => Object.keys(G.CAST).filter(k => !G.CAST[k].hidden),   // 隐藏人物不进攻略，免得剧透
  clique: G => Object.keys(G.CLIQUES),
  dealer: G => Object.keys(G.DEALERS),
  lace: G => Object.keys(G.LACE),
  lever: G => Object.keys(G.LEVERS),
  item: G => Object.keys(G.ITEMS),
  realm: G => G.REALMS.map((_, i) => String(i)).slice(1),
  war: G => G.WAR_STAGES.map((_, i) => String(i)),
  sin: G => Object.keys(G.SINS),
};

const table = (head, rows) => rows.length
  ? [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.map(c => String(c ?? '').replace(/\|/g, '｜').replace(/\n/g, ' ')).join(' | ')} |`)].join('\n')
  : '（无）';

export function tables(h) {
  const { G, mark, ref, pct } = h;
  const lang = h.lang || 'zh', tx = h.tx || (s => s);
  const L = (zh, en) => lang === 'en' ? en : zh;
  const J = (a, zh = '、', en = ', ') => a.join(L(zh, en));
  const itemName = id => ref('item', id);
  const items = list => J(list.map(([id, n]) => `${itemName(id)}${n > 1 ? `×${n}` : ''}`));
  const stones = n => L(`${n} 灵石`, `${n} stones`);
  const lv = (t, l) => L(`${ref('tech', t)}${l}重`, `${ref('tech', t)} Lv ${l}`);
  const markupOf = id => (by(G.DIFFICULTIES)[id] || G.diff()).markup;

  // 在新开的一局里实际开一炉：放进原料与模块，过 nights 夜，返回产出。配方以游戏自己的 machineRun 为准
  function craft(type, inputs, { mods = [], tech = {}, nights = 1, retreat = false } = {}) {
    h.fresh();
    Object.assign(G.S.tech, tech);
    G.S.retreat = retreat;
    const m = G.addMachine(type);
    const put = (slot, list) => list.forEach(([id, n = 1, extra = {}]) => {
      for (let i = 0; i < n; i++) if (!G.autoPlace(G.makeItem(id, { q: 60, ...extra }), [G.gridOf(m, slot)])) throw new Error(`${ref('machine', type)}的${slot}格放不下${itemName(id)}`);
    });
    put('in', inputs); put('mod', mods);
    const msgs = [];
    for (let i = 0; i < nights; i++) {
      const c = G.machineCheck(m);
      if (!c.ok) return { ok: false, msg: c.msg, out: [] };
      msgs.push(G.machineRun(m));
    }
    const got = [...G.itemsIn(G.gridOf(m, 'out')), ...G.itemsIn('floor')];
    const out = got.reduce((o, it) => (o[it.id] = (o[it.id] || 0) + 1, o), {});
    // 显示用游戏自己的名字（灵水按纯度叫法不同）
    const shown = got.reduce((o, it) => (o[tx(G.itemName(it))] = (o[tx(G.itemName(it))] || 0) + 1, o), {});
    return { ok: true, msg: msgs.join('；'), out: Object.entries(out), shown: J(Object.entries(shown).map(([n, k]) => `${n}${k > 1 ? `×${k}` : ''}`)) };
  }

  // 探测：在新开的一局里试出规则，不抄常数
  const probe = {
    // 关注到多少会被锁拿
    heatLimit() { for (let x = 0; x <= 200; x++) { h.fresh(); G.S.flags.savior = 0; G.S.heat = x; G.checkHeat(); if (G.S.over) return x; } return null; },
    // 头一期租金在第几日收
    firstRentDay() { return h.fresh().rentDue; },
    // 交过一期后，隔几日再收
    rentEvery() { h.fresh(); G.S.stones = 99999; G.S.day = G.S.rentDue; G.S.rentOwed = G.rentAmount(); G.payRent(); return G.S.rentDue - G.S.day; },
    // 交不上租：宽限几日、欠款涨到几倍
    rentGrace() { h.fresh(); G.S.stones = 0; G.S.day = G.S.rentDue; G.rentCheck(); return { days: G.S.grace, mul: n2(G.S.rentOwed / G.rentAmount()) }; },
    // 打点巡查的价钱随关注涨多少
    bribe(heat) { h.fresh(); G.S.heat = heat; return G.inspectionCost(); },
    // 拾荒客拾荒多翻几次
    diggerExtra() { h.fresh('normal', 'digger'); G.startScavenge(G.LOCATIONS[0].id); return G.S.scav.tries - G.LOCATIONS[0].tries; },
    // 每日来客
    customers() { h.fresh(); G.itemsIn('display').forEach(it => G.destroyItem(it)); return G.customerCount(); },
    // 你不治，一直熬 nights 夜，有多少死于这一状态
    deathRate(kind, sev, nights, n = 400) {
      return h.sim(n, () => {
        h.fresh(); G.S.flags.savior = 0; G.addCond('me', kind, sev);
        for (let i = 0; i < nights && !G.S.over; i++) { G.condTick(); G.S.day++; }
        return !!G.S.over;
      });
    },
  };

  return {
    craft, probe,

    // 难度：铺契、租金倍率、加价、顾客出价、巡查
    diffs() {
      return table(L(['难度', '铺契', '租金', '货郎与设备加价', '顾客出价', '巡查频率', '说明'], ['Difficulty', 'Deed', 'Rent', 'Peddler & equipment markup', 'Customer offers', 'Inspections', 'Notes']),
        G.DIFFICULTIES.map(d => { mark('diff', d.id); return [`**${tx(d.name)}**`, stones(d.deed), `×${d.rent}`, pct(d.markup), `×${d.sell}`, `×${d.inspect}`, tx(d.desc || '')]; }));
    },

    // 开局：灵石、设备、货、手艺、名声
    starts() {
      return table(L(['开局', '灵石', '设备', '随身货物', '手艺', '另有', '说明'], ['Start', 'Stones', 'Equipment', 'Goods on hand', 'Skills', 'Also', 'Notes']),
        G.STARTS.map(s => {
          mark('start', s.id);
          const extra = [];
          if (s.heat) extra.push(L(`执法堂关注 ${s.heat}`, `Enforcement Hall attention ${s.heat}`));
          if (s.rep) extra.push(J(Object.entries(s.rep).map(([f, v]) => L(`${ref('faction', f)}声望${v > 0 ? '+' : ''}${v}`, `${ref('faction', f)} reputation ${v > 0 ? '+' : ''}${v}`))));
          if (s.perks) extra.push(J(Object.keys(s.perks).map(k => ({
            fence: L('熟识销赃门路', 'knows the fencing channels'), hidden: L('自带夹层暗格', 'a built-in hidden compartment'),
            digger: L(`拾荒多翻 ${probe.diggerExtra()} 次`, `${probe.diggerExtra()} extra searches when scavenging`),
            gumaster: L(`独门${ref('tech', 'gumaster')}`, `exclusive ${ref('tech', 'gumaster')}`) })[k] || k)));
          if (s.crystals) extra.push(L(`阵眼多 ${s.crystals} 块充满的灵晶`, `${s.crystals} extra fully charged spirit crystals in the array core`));
          return [`**${tx(s.name)}**${s.tag ? L(`（${s.tag}）`, ` (${tx(s.tag)})`) : ''}`, s.stones, J((s.machines || []).map(t => ref('machine', t))) || '—',
            items((s.items || []).concat((s.into || []).map(x => [x[2], x[3]]))) || '—',
            J(Object.entries(s.tech || {}).map(([t, l]) => lv(t, l))) || '—', J(extra, '；', '; ') || '—', tx(s.desc || '')];
        }));
    },

    // 租金：每期多少（当前难度）
    rents(n = 10) {
      return table([L('期', 'Term'), ...Array.from({ length: n }, (_, i) => L(`第${i + 1}期`, `#${i + 1}`))],
        [[L('租金', 'Rent'), ...Array.from({ length: n }, (_, i) => G.rentAmount(i))]]);
    },

    upgrades() {
      return table(L(['扩建', '价钱', '前置', '效果'], ['Upgrade', 'Price', 'Requires', 'Effect']),
        G.UPGRADES.map(u => { mark('upgrade', u.id); return [`**${tx(u.name)}**`, u.price, u.need ? ref('upgrade', u.need) : '—', tx(u.desc)]; }));
    },

    // 货郎常备货：底价（未计难度加价、魔宗声望折扣、行情）与要求的魔宗声望
    supply() {
      return table(L(['货', '底价', '要魔宗声望'], ['Item', 'Base price', 'Demon Sect rep needed']),
        G.SUPPLY.map(([id, p, rep]) => [itemName(id), p, rep <= -100 ? '—' : rep]));
    },

    dealers() {
      return Object.entries(G.DEALERS).map(([k, d]) => {
        mark('dealer', k);
        return L(`**${d.name}**：进货价为底价×${d.price}，${d.lag ? `行情涨落传到他那儿只剩${pct(d.lag)}` : '不随行情涨落'}；收你的货按估值的 ${pct(d.sellK)} 付钱${d.stolenOk ? '，收赃' : ''}。\n`
          + `- 卖：${d.sells.map(([id, lot]) => `${itemName(id)}（${lot}件一批）`).join('、')}\n- 收：${d.buys.map(itemName).join('、')}`,
          `**${tx(d.name)}**: sells at base price ×${d.price}; ${d.lag ? `only ${pct(d.lag)} of market swings reach him` : 'his prices ignore market swings'}; buys your goods at ${pct(d.sellK)} of their value${d.stolenOk ? ', and takes stolen goods' : ''}.\n`
          + `- Sells: ${J(d.sells.map(([id, lot]) => `${itemName(id)} (lots of ${lot})`))}\n- Buys: ${J(d.buys.map(itemName))}`);
      }).join('\n\n');
    },

    machines(diffId = 'normal') {
      const mk = markupOf(diffId);
      return table(L(['设备', '价钱', '灵力/夜', '体力/精神每夜', '入料格', '产出格', '用途'], ['Equipment', 'Price', 'Power/night', 'Stamina/focus per night', 'Input slots', 'Output slots', 'Use']),
        Object.entries(G.MACHINES).map(([k, m]) => {
          mark('machine', k);
          const [st, sp] = G.MACHINE_COST[k] || [0, 0];
          return [`**${tx(m.name)}**`, Math.round(m.price * (1 + mk)), m.power, `${st}/${sp}`,
            m.stalls ? L(`每栏饲料 ${m.stallSize} 格＋灵宠 ${m.stallSize} 格，${m.stalls}–${m.stallMax} 栏（加盖每栏 ${Math.round(m.stallPrice * (1 + mk))}）`,
              `per pen ${m.stallSize} feed + ${m.stallSize} pet slots, ${m.stalls}–${m.stallMax} pens (extra pen ${Math.round(m.stallPrice * (1 + mk))})`)
              : m.in ? m.in.join('×') + (m.pot ? L(`（${m.potLabel}格 ${m.pot.join('×')}）`, ` (${tx(m.potLabel)} ${m.pot.join('×')})`) : '') : '—', m.out ? m.out.join('×') : '—', tx(m.desc || '')];
        }));
    },

    // 配方：每一行都真的开一炉验证
    recipes(rows) {
      return table(L(['设备', '放进去', '模块', '条件', '开炉后得到'], ['Equipment', 'Put in', 'Modules', 'Conditions', 'Result']), rows.map(([type, inputs, opt = {}]) => {
        const r = craft(type, inputs, opt);
        if (!r.ok) throw new Error(`${ref('machine', type)}放 ${items(inputs)} 开不了炉：${r.msg}`);
        if (!r.out.length) throw new Error(`${ref('machine', type)}放 ${items(inputs)} 什么也没产出`);
        const cond = J([...Object.entries(opt.tech || {}).map(([t, l]) => lv(t, l)), opt.retreat ? L('闭关', 'in seclusion') : '', opt.nights > 1 ? L(`${opt.nights} 夜`, `${opt.nights} nights`) : ''].filter(Boolean));
        mark('machine', type);
        return [ref('machine', type), items(inputs) || '—', items(opt.mods || []) || '—', cond || '—', r.shown];
      }));
    },

    techs() {
      // 一二重写货郎的价钱与声望；三重往上写哪一方的功勋换、哪几位行家肯传艺
      const merit = id => Object.entries(G.MERIT_SHOP).map(([f, l]) => [f, l.find(([x]) => x === id)]).find(([, x]) => x);
      const higher = b => {
        const m = merit(b[0]), who = G.TEACHERS[b[1]].who;
        who.forEach(pid => mark('char', pid));
        return [m ? L(`${G.CHANNEL_NAME[m[0]]}功勋 ${m[1][1]}`, `${tx(G.CHANNEL_NAME[m[0]])} merit ${m[1][1]}`) : '',
          L(`${who.map(pid => ref('char', pid)).join('、')}好感 ${G.teachAff(b[2])} 传艺`, `taught by ${J(who.map(pid => ref('char', pid)))} at affinity ${G.teachAff(b[2])}`)].filter(Boolean).join(' / ');
      };
      return table(L(['功法', '管哪些设备', '最高', '效果', '秘籍（价钱 · 要魔宗声望；三四重：功勋 / 传艺）'], ['Technique', 'Equipment', 'Max', 'Effect', 'Manuals (price · Demon Sect rep; Lv 3–4: merit / teaching)']),
        Object.entries(G.TECHS).map(([k, t]) => {
          mark('tech', k);
          const books = t.exclusive ? [L(`养蛊人独门：没有秘籍，养蛊攒经验自动升重（${G.GU_XP.slice(2).map((x, i) => `${i + 2}重 ${x}`).join('、')}）`,
            `Gu breeder exclusive: no manuals; levels up on its own with gu-raising experience (${J(G.GU_XP.slice(2).map((x, i) => `Lv ${i + 2} at ${x}`))})`)]
            : G.BOOKS.filter(b => b[1] === k).map(b => { mark('item', b[0]); return `${L(`${b[2]}重《${b[5]}》`, `Lv ${b[2]} *${tx(b[5])}* `)}${b[2] > G.BOOK_SHOP_MAX ? higher(b) : `${b[3]} · ${b[4] <= -100 ? '—' : b[4]}`}`; });
          return [`**${tx(t.name)}**`, J(t.machines.map(m => ref('machine', m))) || '—', t.max, tx(t.desc), J(books, '；', '; ') || '—'];
        }));
    },

    actions() {
      return table(L(['行动', '体力', '精神'], ['Action', 'Stamina', 'Focus']), Object.entries(G.ACTION_COST).map(([k, [st, sp]]) => [ref('action', k), st, sp]));
    },

    // 中品（品质 50）的数，另列下品（品质 15）与极品（品质 95）：真的拿这件货算一遍
    restores() {
      const at = (id, q) => G.restoreOf(G.makeItem(id, { q })).map(v => `+${v}`).join(' / ');
      return table(L(['服下', '中品 体力 / 精神', '下品（15）', '极品（95）'], ['Consumed', 'Mid grade stamina / focus', 'Low (15)', 'Supreme (95)']), Object.entries(G.RESTORE).filter(([, r]) => r[0] || r[1])
        .map(([id]) => [itemName(id), at(id, 50), at(id, 15), at(id, 95)]));
    },

    locations() {
      return G.LOCATIONS.map(l => {
        mark('loc', l.id);
        const hz = l.hazard, w = l.loot.reduce((s, [, x]) => s + x, 0);
        const loot = J(l.loot.slice().sort((a, b) => b[1] - a[1]).map(([id, x]) => `${itemName(id)} ${pct(x / w)}`));
        return L(`### ${l.name}\n\n${l.desc}\n\n- 可翻找 ${l.tries} 次；每次找到东西 ${pct(l.find)}；初始遇险 ${pct(l.danger)}，每翻一次再高 ${pct(0.04)}\n`
          + `- 遇险：${hz.text}${hz.cond ? `（可能${ref('cond', hz.cond[0])}）` : ''}${hz.cost ? `，丢 ${hz.cost} 灵石` : ''}${hz.heat ? `，执法堂关注 +${hz.heat}` : ''}\n`
          + `- 常见：${loot}`
          + (l.warLoot ? `\n- 开战以后还能翻到：${l.warLoot.map(([id]) => itemName(id)).join('、')}` : ''),
          `### ${tx(l.name)}\n\n${tx(l.desc)}\n\n- ${l.tries} searches; each finds something ${pct(l.find)} of the time; starting danger ${pct(l.danger)}, rising ${pct(0.04)} with each search\n`
          + `- Danger: ${tx(hz.text)}${hz.cond ? ` (may cause ${ref('cond', hz.cond[0])})` : ''}${hz.cost ? `, lose ${hz.cost} stones` : ''}${hz.heat ? `, Enforcement Hall attention +${hz.heat}` : ''}\n`
          + `- Common finds: ${loot}`
          + (l.warLoot ? `\n- Once war breaks out, also: ${J(l.warLoot.map(([id]) => itemName(id)))}` : ''));
      }).join('\n\n');
    },

    realms() {
      return table(L(['境界', '冲关要攒的修为', '破境之物'], ['Realm', 'Cultivation needed to break through', 'Breakthrough item']), G.REALMS.map((r, i) => [i, r]).filter(([i]) => i).map(([i, r]) => {
        mark('realm', i);
        return [`**${tx(r.name)}**`, r.need || L('已到顶', 'peak'), r.key ? itemName(r.key) : '—'];
      }));
    },

    cultXp() {
      return table(L(['服炼', '修为', '损善名'], ['Refined', 'Cultivation', 'Hurts virtue']), Object.entries(G.CULT_XP).map(([id, [xp, evil]]) => [itemName(id), xp, evil ? L('是', 'yes') : '']));
    },

    conds() {
      return table(L(['状态', '三重', '比斗每重', '自然恢复', '恶化', '致命', '可治'], ['Condition', 'Three levels', 'Combat per level', 'Natural recovery', 'Worsens', 'Lethal', 'Cured by']), Object.entries(G.CONDS).map(([k, c]) => {
        mark('cond', k);
        return [`**${tx(c.name)}**`, c.grade.map(tx).join(' → '), `-${c.combat}`,
          c.heal ? L(`每 ${c.heal} 天降一重`, `drops a level every ${c.heal} days`) : (k === 'poisoned' ? L('只有微毒会自己退', 'only mild poison fades on its own') : L('不会', 'never')),
          c.worsen ? L(`每 ${c.worsen} 天加一重`, `gains a level every ${c.worsen} days`) : '—',
          c.lethal ? L(`第三重每夜 ${pct(c.lethal)}，再添一重当场毙命`, `${pct(c.lethal)} per night at level 3; one more level kills on the spot`) : '—', J(c.cure.map(itemName))];
      }));
    },

    healers() {
      return table(L(['医者', '身份', '族', '大约第几日登场', '治', '诊金底价/重'], ['Healer', 'Title', 'Faction', 'Appears around day', 'Treats', 'Base fee per level']), Object.values(G.CAST).filter(d => d.healer).map(d => {
        mark('healer', d.id); mark('char', d.id);
        return [`**${tx(d.name)}**`, tx(d.title), ref('faction', d.faction), d.start.day || 1, J(d.healer.heals.map(k => ref('cond', k))), d.healer.fee];
      }));
    },

    // 诊金：在新开一局里摆好伤势与交情，直接问游戏要价
    healFees(ids, sev = { injured: 3 }) {
      const moods = [[L('仇视', 'Hostile'), -60], [L('冷淡', 'Cold'), -20], [L('平平', 'Neutral'), 0], [L('友善', 'Friendly'), 30], [L('亲厚', 'Close'), 70]];
      return table([L('医者', 'Healer'), ...moods.map(m => m[0])], [].concat(ids).map(id => [`**${ref('char', id)}**`, ...moods.map(([, aff]) => {
        h.fresh();
        G.startStory(id, id, G.CAST[id].start.node || Object.keys(G.CAST[id].nodes)[0], 99);
        const p = G.S.people[id];
        Object.assign(p, G.CAST[id].traits || {}); p.visits = 1; p.aff = aff;
        for (const [k, s] of Object.entries(sev)) G.addCond('me', k, s);
        const f = G.healFee(p);
        return f == null ? L('不肯治', 'refuses') : f;
      })]));
    },

    // 分档：把 f(-100..100) 扫一遍，连续同名的一段算一档
    bands(f, lo = -100, hi = 100) {
      const out = [];
      for (let x = lo; x <= hi; x++) { const v = f(x); if (!out.length || out[out.length - 1].v !== v) out.push({ v, from: x, to: x }); else out[out.length - 1].to = x; }
      return table(L(['档', '范围'], ['Tier', 'Range']), out.map(b => [`**${tx(b.v)}**`, b.from === lo ? L(`${b.to} 及以下`, `${b.to} or less`) : b.to === hi ? L(`${b.from} 及以上`, `${b.from} or more`) : L(`${b.from} ～ ${b.to}`, `${b.from} to ${b.to}`)]));
    },

    // 因果：作到第几桩、在第几日，若败露要赔多少（在新开的一局里照游戏的算法逐桩记账）
    fateStakes(w = 2, days = [10, 30, 60], upto = 8) {
      return table([L('这是第几桩（分量相同）', 'Deed no. (same weight)'), ...days.map(d => L(`第 ${d} 日作恶`, `Committed on day ${d}`))], Array.from({ length: upto }, (_, k) => [L(`第 ${k + 1} 桩`, `#${k + 1}`), ...days.map(d => {
        h.fresh(); G.S.day = d;
        for (let i = 0; i < k; i++) G.commitSin('betray', { w });
        return G.fateStake(w);
      })]));
    },
    sins() {
      return table(L(['恶行', '报应找谁', '举例'], ['Sin', 'Who comes for retribution', 'Examples']), Object.entries(G.SINS).map(([k, s]) => { mark('sin', k); return [`**${tx(s.name)}**`, tx(s.who), J(s.how.map(tx), '；', '; ')]; }));
    },
    // 口碑：善名、恶名对客人出价与来客的影响
    trust() {
      const t = G.FATE_TOL[0], rows = [[10, 0], [20, 0], [45, 0], [70, 0], [100, 0], [10, 4 * t], [10, 8 * t]].map(([v, inf]) => {
        h.fresh(); G.S.virtue = v; G.S.fate.infamy = inf;
        return [inf ? L(`恶名 ${inf}`, `Infamy ${inf}`) : L(`善名 ${v}`, `Virtue ${v}`), `${Math.round((G.trustMul() - 1) * 1000) / 10}%`, (G.S.virtue >= 45 ? 1 : 0) - G.fateCustomerLoss()];
      });
      return table(L(['（开局时）', '客人出价', '每日来客（不算熟客荐来的）'], ['(at the start)', 'Customer offers', 'Daily customers (not counting referrals)']), rows);
    },

    // 打听门道：各难度下要多少交情才肯白说，平平时要价多少（以一位贪念中等、不怎么守规矩的行商为例）
    lore() {
      const rows = [];
      for (const d of G.DIFFICULTIES) {
        h.fresh(d.id);
        const p = G.newPerson('ren', { title: '凡人行商' }); p.greed = 0.5; p.integrity = 0.3;
        const cell = (tier, evil) => {
          const t = { id: '_t', tier, evil, who: [] };
          const need = G.loreNeed(p, t);
          p.aff = 0; const o = G.loreOffer(p, t);
          return L(`好感 ${need} 起白说${o.kind === 'sell' ? `；平平时卖 ${o.price}` : ''}`, `free from affinity ${need}${o.kind === 'sell' ? `; sold for ${o.price} at neutral` : ''}`);
        };
        rows.push([`**${tx(d.name)}**`, cell('low', false), cell('mid', false), cell('high', false), cell('high', true)]);
      }
      return table(L(['难度', `${G.LORE_TIER.low}的`, `${G.LORE_TIER.mid}的`, `${G.LORE_TIER.high}的`, `${G.LORE_TIER.high}的偏门`],
        ['Difficulty', tx(G.LORE_TIER.low), tx(G.LORE_TIER.mid), tx(G.LORE_TIER.high), `${tx(G.LORE_TIER.high)}, shady`]), rows);
    },

    factions() {
      return table(L(['族', '说明'], ['Faction', 'Notes']), Object.entries(G.FACTIONS).map(([k, f]) => [`**${tx(f.name)}**`, tx(f.desc)]));
    },

    cliques() {
      return table(L(['派系', '主事', '对头', '爱收', '眼力', '说明'], ['Clique', 'Head', 'Rival', 'Likes', 'Eye', 'Notes']), Object.entries(G.CLIQUES).map(([k, c]) => {
        mark('clique', k);
        return [`**${tx(c.name)}**`, tx(c.head), ref('clique', c.rival), J(c.likes.map(x => ref('cat', x))), c.eye, tx(c.desc)];
      }));
    },

    laces() {
      return table(L(['加料', '用什么', '效果', '被识破的底子'], ['Additive', 'Made from', 'Effect', 'Base detection']), Object.entries(G.LACE).map(([k, l]) => {
        mark('lace', k);
        const src = J(Object.keys(G.ITEMS).filter(id => G.ITEMS[id].additive === k).map(itemName));
        return [`**${tx(l.name)}**`, src, tx(l.desc), pct(l.detect)];
      }));
    },

    levers() {
      return J(Object.keys(G.LEVERS).map(k => `**${ref('lever', k)}**`));
    },

    cast() {
      return table(L(['人物', '身份', '族', '大约第几日登场', '登场机会', '想要', '懂医术'], ['Character', 'Title', 'Faction', 'Appears around day', 'Chance', 'Wants', 'Heals']), Object.values(G.CAST).filter(d => !d.hidden)
        .sort((a, b) => (a.start.day || 1) - (b.start.day || 1))
        .map(d => {
          mark('char', d.id);
          const wish = (d.traits && d.traits.wish) || d.item;
          return [`**${tx(d.name)}**`, tx(d.title), ref('faction', d.faction), d.start.day || 1, d.start.chance != null ? pct(d.start.chance) : L('必来', 'always'),
            wish ? itemName(wish) : '—', d.healer ? J(d.healer.heals.map(k => ref('cond', k))) : ''];
        }));
    },

    tourney() {
      return table(L(['擂台', '报名费', '赏灵石', '可能赏的'], ['Tournament', 'Entry fee', 'Prize stones', 'Possible prizes']), Object.values(G.TOURNEY_PRIZE).map(p => [`**${tx(p.name)}**`, p.fee, p.stones, J(p.items.map(itemName))]));
    },

    weekdays() {
      return table(L(['星期', '说明'], ['Weekday', 'Notes']), G.WEEKDAYS.map(w => [`**${tx(w.name)}**`, tx(w.text)]));
    },
    seasons() {
      return table(L(['季节', '灵草长得', '尸身烂得', '说明'], ['Season', 'Herb growth', 'Corpse rot', 'Notes']), G.SEASONS.map(s => [`**${tx(s.name)}**`, `×${s.growth}`, `×${s.rot}`, tx(s.text)]));
    },
    annual() {
      return table(L(['节庆', '一年中的第几日', '说明'], ['Festival', 'Days of the year', 'Notes']), G.ANNUAL.map(a => [`**${tx(a.name)}**`, `${a.from}–${a.to}`, tx(a.text)]));
    },
    wars() {
      return table(L(['战事', '紧张度起', '战备货涨', '奢侈货', '巡查', '货郎进价', '说明'], ['War stage', 'Tension from', 'War goods rise', 'Luxury goods', 'Inspections', 'Peddler prices', 'Notes']), G.WAR_STAGES.map((w, i) => {
        mark('war', i);
        return [`**${tx(w.name)}**`, w.at, L(`+${pct(w.war)}×战备权重`, `+${pct(w.war)} × war weight`), w.lux ? pct(w.lux) : '—', `×${w.inspect}`, `×${w.supply}`, tx(w.text)];
      }));
    },

    // 一件货从哪儿能刻意弄到：货郎、鬼市与批发处、拾荒（注明险不险）、功勋兑换
    sourcesOf(id) {
      const out = [];
      const sup = G.SUPPLY.find(s => s[0] === id);
      if (sup) out.push(sup[2] > -100 ? L(`货郎（魔宗声望 ${sup[2]}）`, `Peddler (Demon Sect rep ${sup[2]})`) : L('货郎', 'Peddler'));
      for (const d of Object.values(G.DEALERS)) if (d.sells.some(([x]) => x === id)) out.push(tx(d.name));
      for (const l of G.LOCATIONS) if (l.loot.some(([x]) => x === id)) out.push(L(`拾荒·${l.name}${l.danger >= 0.1 ? '（险）' : ''}`, `Scavenge: ${tx(l.name)}${l.danger >= 0.1 ? ' (risky)' : ''}`));
      for (const l of G.LOCATIONS) if ((l.warLoot || []).some(([x]) => x === id) && !l.loot.some(([x]) => x === id)) out.push(L(`开战后拾荒·${l.name}`, `Scavenge in wartime: ${tx(l.name)}`));
      for (const [f, list] of Object.entries(G.MERIT_SHOP)) { const m = list.find(([x]) => x === id); if (m) out.push(L(`${G.FACTIONS[f].name}功勋 ${m[1]}`, `${tx(G.FACTIONS[f].name)} merit ${m[1]}`)); }
      return J(out);
    },

    // 货物图鉴：一类一张表
    catalog() {
      return Object.entries(G.CATS).map(([cat, name]) => {
        const list = Object.entries(G.ITEMS).filter(([, it]) => it.cat === cat);
        if (!list.length) return '';
        return `### ${tx(name)}\n\n` + table(L(['货', '底价', '占格', '标记', '刻意去弄', '说明'], ['Item', 'Base price', 'Size', 'Flags', 'Where to get it', 'Notes']), list.map(([id, it]) => {
          mark('item', id);
          const flags = J([it.contra ? L('仙门禁物', 'Immortal Sect contraband') : '', it.illicit ? L('魔宗禁药', 'Demon Sect banned drug') : '',
            it.additive ? L(`可${G.LACE[it.additive].verb.replace(/^掺了|^下了|^添了|^种了/, '加')}`, `additive: ${tx(G.LACE[it.additive].name)}`) : '',
            it.war ? L('战时涨价', 'pricier in wartime') : '', it.lux ? L('奢侈', 'luxury') : ''].filter(Boolean));
          return [`**${tx(it.name)}**`, it.base, `${it.w}×${it.h}`, flags || '—', this.sourcesOf(id) || L('自己做、客人来卖或机缘', 'craft it, buy it from customers, or luck'), tx(it.desc || '')];
        }));
      }).filter(Boolean).join('\n\n');
    },
  };
}
