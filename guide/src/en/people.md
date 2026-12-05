# People and cliques

[Back to contents](README.md)

Everyone in the servants' quarter remembers what you've done to them: whether they come by, what they offer, whether they'll help you, all depends on their own situation and their rapport with you. The "People" tab shows each person's dealings with you and how their fate is running.

## The Four Factions

{{ T.factions() }}

The higher your reputation with a faction, the more of its customers come, the fuller their purses, the higher their offers, and the harder it is for them to catch you in a lie. Demon Sect reputation also decides what the Peddler is willing to sell, up to which of the first two levels he'll sell manuals, and how quickly the Enforcement Hall's attention fades each night.

## Rapport

Affinity comes in five bands:

{{ T.bands(a => MOOD_NAME[mood(a)]) }}

People who like you offer fairer prices and will speak up for you, and healers charge you a smaller fee (see [Wounds, poison, healers and death](health.md)); people who are hostile to you will come to your door to make trouble.

## Gifts

On the "People" tab you can give anyone you've met an item or spirit stones, once a day. What they care about is how useful the thing is to them: the very thing they've been longing for (shown as "Wants" on the "People" tab) earns the most gratitude; the tighter their purse and the greedier they are, the better it works.{{! (() => { fresh(); const p = Object.values(S.people).find(p => p.visits !== undefined); p.wish = 'pill_qi'; const it = makeItem('pill_qi', { q: 60 }); const a = giftValue(p, it); p.wish = 'iron_ore'; return a > giftValue(p, it); })() }}

## Virtue

Telling the truth, dealing fairly and helping the weak raise your virtue; cheating, devouring souls and killing lower it.

{{ T.bands(v => VIRTUE_NAME(v), 0, 100) }}

- **Good word of mouth**: an honest shop gets customers who are willing to pay more; once your virtue reaches {{ VIRTUE_NAME(45) }}, one extra customer comes each day; once you have genuinely helped (charity, letting someone go, protecting evidence…) {{ (() => { fresh(); for (let i = 0; i < 20; i++) { fateMerit(newPerson('ren'), 2); if (patronBonus()) return i + 1; } })() }} people, the regulars they send your way add one more. Word of mouth tops out at virtue {{ (() => { for (let v = 0; v <= 100; v++) { fresh(); S.virtue = v; const a = trustMul(); S.virtue = v + 1; if (trustMul() === a && v > 20) return v; } })() }}; beyond that you're just paying for a reputation.
- With a name for virtue, more people come to your door begging for help, and sellers feel free to ask more; too much virtue without the cultivation to back it up, and everyone takes you for a soft touch.
- **Kindness repaid**: the people you've helped remember you. Mostly it's just a parcel, a piece of news, a few hundred spirit stones; now and then someone who has made good comes back to repay you — a cheaper shop deed, a protective talisman (spares you one arrest, eviction or violent death), a breakthrough item, a great treasure. Provided you're strong enough yourself: at {{ REALMS[2].name }}, or with enough power behind you.{{! (() => { fresh(); S.cult.lv = 2; return strongEnough(); })() }}
- **Windfalls**: if you have a name for virtue and no infamy, the further the days go on, the more likely you are to stumble onto a great opportunity — likewise a cheaper shop deed, a protective talisman, a breakthrough item or a great treasure.{{! (() => { fresh(); S.virtue = 60; S.day = 80; const r = Math.random; Math.random = () => 0; const a = JSON.stringify([S.flags.deedMul, S.flags.savior || 0, S.cult.xp, Object.keys(S.items).length]); karmaTick(); Math.random = r; return a !== JSON.stringify([S.flags.deedMul, S.flags.savior || 0, S.cult.xp, Object.keys(S.items).length]); })() }}{{! (() => { fresh(); S.virtue = 60; S.day = 80; S.fate.infamy = Math.ceil(fateTolerance()); const r = Math.random; Math.random = () => 0; const a = JSON.stringify([S.flags.deedMul, S.flags.savior || 0, S.cult.xp, Object.keys(S.items).length]); karmaTick(); Math.random = r; return a === JSON.stringify([S.flags.deedMul, S.flags.savior || 0, S.cult.xp, Object.keys(S.items).length]); })() }}

{{ T.trust() }}

## Karma

Every sin is a gamble. Each time you do evil — sell someone out, fence and cover for stolen goods, swindle, take a life — you run up a karmic debt that comes due {{ FATE_WAIT[0] }}–{{ FATE_WAIT[1] }} days later: **{{ pct(1 - FATE_ODDS) }} nothing comes of it, {{ pct(FATE_ODDS) }} retribution comes knocking**. In stories, the buttons for these choices, and for reporting and blackmail, all show the stake of that throw; tap the "Sin" badge in the top bar to see your outstanding debts.

{{ T.sins() }}

This is a demon sect: swindling and selling people out for a bounty are everyday business. There is no Heaven to avenge anyone; the only ones who come to collect are the victims, their family and friends, and the Enforcement Hall. Early on nobody minds a little evil — before day {{ FATE_TOL_DAYS[0] }}, it takes {{ (() => { fresh(); S.day = FATE_TOL_DAYS[0]; const a = fateStake(1); for (let k = 1; k < 200; k++) { commitSin('fraud', { w: 1 }); if (fateStake(1) >= 2 * a) return k + 1; } })() }} sins of the same weight for the stake to double; as your shop grows, more eyes are on you, and by day {{ FATE_TOL_DAYS[1] }} it takes only {{ (() => { fresh(); S.day = FATE_TOL_DAYS[1]; const a = fateStake(1); for (let k = 1; k < 200; k++) { commitSin('fraud', { w: 1 }); if (fateStake(1) >= 2 * a) return k + 1; } })() }}. The later it gets, the faster the base stake of each sin climbs too.{{! fateTolerance(1) === FATE_TOL[0] && fateTolerance(999) === FATE_TOL[1] }}

The principal that retribution makes you pay grows with the evil you've done **in total**, and grows the later it gets. Taking a betrayal (weight two) as an example, if it comes out you pay:

{{ T.fateStakes(2, [10, 30, 60, 90], 16).split('\n').filter((l, i) => i < 2 || [1, 2, 4, 6, 8, 12, 16].includes(i - 1)).join('\n') }}

- You pay in spirit stones first; if that isn't enough, they carry off your most valuable goods; if you still can't cover it, you **go bust**: you're beaten until you're left with a {{ CONDS.injured.grade[1] }}, and the Enforcement Hall's attention shoots up — if you're already hurt, or already under heavy attention, this could be the end of you.{{! (() => { fresh(); S.stones = 0; S.day = 60; S.fate.n = 12; commitSin('harm', { w: 3 }); const r = Math.random; Math.random = () => 0; S.day = 80; fateTick(); Math.random = r; return S.fate.busts === 1 && condSev('me', 'injured') >= 2; })() }}
- **Infamy**: every sin that comes out raises your infamy (one point for a petty sin, two for betrayal or fencing, three for taking a life), and customers knock their prices down to match, by up to {{ pct((fresh(), S.fate.infamy = 999, infamyDiscount())) }}. At first, at {{ FATE_TOL[0] }} infamy kindness repaid and windfalls stop coming, at {{ 4 * FATE_TOL[0] }} one fewer customer comes each day (and people entrusting you with evidence or begging for charity stop coming too), and at {{ 8 * FATE_TOL[0] }} two fewer; these thresholds tighten as the world hardens, dropping by day {{ FATE_TOL_DAYS[1] }} to {{ FATE_TOL[1] }}, {{ 4 * FATE_TOL[1] }} and {{ 8 * FATE_TOL[1] }}.
- **Washing your hands**: go {{ FATE_FADE }} days without a sin and your old sins fade by the weight of {{ FATE_TOL[1] }}–{{ FATE_TOL[0] }} petty sins (less the later it gets); every {{ FATE_MERIT }} virtue you earn through good deeds of any weight wipes out the same amount. The principal on your next sin falls accordingly.
- **Striking the balance**: early on, when money is tight, a sin or two carries a small stake and a big payoff; keep at it and the stakes keep doubling, faster the later it gets — play enough coin flips and sooner or later you'll lose one you can't afford. You can survive being purely good, it's just slow; the real money is in steering between the two — take a risk when you're short, go straight and do good when you win, and wait for the old sins to fade before the next one.

## The Four Cliques

There are four powers inside the Blood Fiend Sect. Deal with one often enough and you go from stranger to honored guest to trusted confidant; with enough rapport you can join it, in exchange for exclusive weekly deals — but its rivals will hold it against you.

{{ T.cliques() }}

## Lacing

Anything that can be eaten or drunk and does a person good — pills, spirit drinks, spirit fruits, herbs and medicinal yao parts that restore strength, raise cultivation or cure injuries and poisons — can be secretly laced with something. It looks no different from the outside, and you sell it or give it away as usual. Right now the things you can lace are: {{ list(Object.keys(ITEMS).filter(isLaceable).map(id => ref('item', id))) }}. Souls, essence blood, yao cores and the like, the stuff of soul-devouring and blood-drinking, incense that gets burned, and things that are lacing agents themselves can't be laced.

{{! Object.keys(ITEMS).filter(id => restoreOf(makeItem(id, { q: 50, purity: 99.95 })) || CULT_XP[id] || Object.values(CONDS).some(c => c.cure.includes(id))).every(id => isLaceable(id) || ['dan', 'yin', 'zhi'].indexOf(ITEMS[id].cat) < 0 || JUNK.includes(id) || ITEMS[id].additive) }}

{{! Object.keys(ITEMS).filter(isLaceable).every(id => { const it = makeItem(id, { q: 50, purity: 99.95 }); return !ITEMS[id].additive && ITEMS[id].cat !== 'gu' && (restoreOf(it) || cultXp(it) || id === 'water' || Object.values(CONDS).some(c => c.cure.includes(id))); }) }}

Only things that can be consumed will take lacing; the lacing agents themselves — Corpse Poison, Spider Venom, Lethe Powder, gu, Love Gu and so on — can't be laced with anything. Fakes and passed-off goods take lacing just the same: what counts is whether the thing can be eaten, not whether it's genuine.{{! (() => { fresh(); const f = giveItem('pill_found', { fake: true }), d = giveItem('pill_qi', { q: 30 }); dressUp(d, 1); return canLace(f) && canLace(d) && ['corpse_poison', 'spider_venom', 'wangyou', 'gu', 'love_gu', 'gu_venom'].every(id => !isLaceable(id)); })() }}

{{ T.laces() }}

The sharper the other party and the less they trust you, the likelier they are to see through it; if they do, that's an incident, and the victim will come to your door demanding an explanation.

**Lacing only works once it's eaten.** If the buyer or recipient doesn't spot it there and then, they take it home: most likely they eat it themselves, but they may pass it on to someone of their own people (anything bought as a gift always gets given away) — whoever eats it is the one it works on. When goods you laced with your own hands change hands, you'll hear at night whose belly they ended up in.{{! (() => { fresh(); const p = newPerson('ren'); p.savvy = 0; const r0 = Math.random; Math.random = () => 0.99; const t = giveItem('pill_qi'); laceWith(t, giveItem('corpse_poison')); const h = p.health; applyLace(p, t, 'sale'); const before = p.health === h; S.day += 5; eatStash(p); Math.random = r0; return before && p.health < h; })() }}

**The market also has goods that someone else has laced, and fakes.** About {{ pct(sim(4000, () => !!marketLace('pill_qi', {}, 0.2).laced)) }} of the pills and spirit wines at the Ghost Market are laced, and half its antiques are fakes; so is about {{ pct(sim(4000, () => !!marketLace('pill_qi', {}, 0.15).laced)) }} of what Demon Sect customers bring in to sell, and now and then something of the Peddler's. Most of it is laced with Lethe Powder, some with Corpse Poison or Heart-Eater Gu. You can't tell from the outside; only **inspecting** the goods shows it up — the lacing is done with a skill of grade one to three, and you'll only smell it out with a good enough demon-revealing mirror, or if you've learned that particular technique yourself.{{! (() => { fresh(); const a = makeItem('pill_qi', { laced: 'addict', laceGrade: 3 }); quickInspect(a); const no = !a.lacedSeen; S.laceKnown = { addict: 1 }; quickInspect(a); return no && a.lacedSeen; })() }}

When goods like that land in your hands, what you do is up to you:

- **Take the loss**: throw it out, or dump it on the Peddler (he smells it at once and pays only a tenth of the price). If you take it yourself without knowing, Lethe Powder drains your focus, Corpse Poison brings on {{ CONDS.poisoned.grade[1] }}, and someone else's gu has to be forced out with your qi, costing you one level of injury (you won't become gu-bound).
- **Pass it on to some other sucker**: sell it as sound goods. Selling it unknowingly isn't a sin on your part, you're just taking the fall for someone else — but if the buyer sees through it they still come after you; sell it knowingly and the karmic debt is yours.{{! (() => { fresh(); const p = newPerson('ren'); p.savvy = 0; const r0 = Math.random; Math.random = () => 0.99; const q = newPerson('ren'); q.savvy = 0; applyLace(p, makeItem('pill_qi', { laced: 'poison' }), 'sale'); applyLace(q, makeItem('pill_qi', { laced: 'poison', lacedSeen: true }), 'sale'); S.day += 5; eatStash(p); const n1 = S.fate.debts.length; eatStash(q); Math.random = r0; return n1 === 0 && S.fate.debts.length === 1; })() }}
- **Learn from it and do worse**: take apart laced goods you've caught, work out the ingredient, and learn how that one is done; fakes and passed-off goods can likewise be taken apart to learn forgery and passing off. Once you've learned it your hand is cleaner (roughly half the chance of being caught), and Lethe Powder can push someone two levels deeper into addiction in one go. The shady side of picking up know-how (see "Picking Up Know-how" below) teaches these crafts too.{{! (() => { fresh(); const p = newPerson('ren'); p.savvy = 0.6; const t = makeItem('pill_qi'); t.laced = 'poison'; t.lacedBy = 'me'; const a = laceDetectChance(p, t); S.laceKnown = { poison: 1 }; return laceDetectChance(p, t) < a * 0.6; })() }}

## Making People Do as They're Told

These are the hooks you can order people around with: {{ T.levers() }}. People under your control can pay you tribute, keep an eye on the Enforcement Hall for you and dig up information, and landlords, stewards, inspectors and the like each have their own "favors" to offer. Every order you give might be found out.

## Planting Gu

Only the [[start:gu]] can plant gu, through the unique [[tech:gumaster]]: there's no manual, no one to teach it, and merit can't buy it; you gain experience by raising gu (hatching, feeding, growing, laying eggs, spitting venom, devouring each other), and level up automatically once you have enough. Each level makes your gu grow faster, lay more often and breed more venomous young.

You can't put a gu on someone face to face; it can only go in by **lacing**: mix the gu into something that can be eaten or drunk, sell it or give it away, and **whoever eats it is gu-bound**. If the buyer or recipient passes it on, the one who ends up gu-bound is whoever they gave it to. People who don't understand gu can't lace with it — in a layman's hands a gu is just a dead bug; and if you eat it yourself, nothing happens at all.{{! (() => { fresh(); const t = giveItem('pill_qi'); const no = !!laceWith(t, giveItem('gu', { growth: 100, tox: 40 })) && !t.laced; fresh('normal', 'gu'); S.cult.lv = 2; const p = newPerson('ren'), q = newPerson('ren'); const r0 = Math.random; Math.random = () => 0.99; const a = giveItem('pill_qi'); laceWith(a, giveItem('gu', { growth: 100, tox: 40 })); applyLace(p, a, 'sale'); const before = guBound(p); S.day += 5; eatStash(p); const b = giveItem('pill_qi'); laceWith(b, giveItem('gu', { growth: 100, tox: 40 })); applyLace(q, b, 'sale', true); const n = eatStash(q); const me = giveItem('pill_qi'); laceWith(me, giveItem('gu', { growth: 100, tox: 40 })); const st = S.vit.st; consume(me); Math.random = r0; return no && !before && guBound(p) && !guBound(q) && !q.stash.length && n.some(x => x.text.includes('转送')) && !condSev('me', 'injured'); })() }}

- **Getting it in**: each level lets you handle one more tier of gu — level one can lace in Heart-Eater Gu and Golden Silkworm Gu, level two Myriad Venom Gu, level three the Gu King.
- **Making it take**: the gu only takes hold if the eater's cultivation is no higher than yours (at level {{ TECHS.gumaster.max }}, up to one realm above you) and they don't already carry a gu; a gu that can't take hold dies in the belly. When they receive the goods, the sharper they are and the less they trust you, the likelier they are to spot it; the more venomous the gu, the better hidden it is.{{! (() => { fresh('normal', 'gu'); S.tech.gumaster = 3; const p = newPerson('ren'); p.savvy = 0.6; const a = giveItem('pill_qi'), b = giveItem('pill_qi'); laceWith(a, giveItem('gu', { growth: 0, tox: 10 })); laceWith(b, giveItem('gu', { growth: 100, tox: 60 })); return laceDetectChance(p, b) < laceDetectChance(p, a); })() }}
- **The gu-bound**: you order them about with "{{ LEVERS.gu.name }}"; if they refuse, the gu gnaws at their heart and leaves them with a {{ CONDS.injured.grade[1] }} — a gu can't kill. In a fight with you they drop a realm; in their dealings with you, holding a grudge, seeing through your lacing, stirring up incidents and taking revenge are mostly held down by the gu (about {{ pct(0.6) }} at level one, another tenth for each level). They can't manage a smile when they see you, either.{{! (() => { fresh('normal', 'gu'); S.cult.lv = 2; const p = newPerson('ren'); p.visits = 1; const r0 = Math.random; Math.random = () => 0.99; const t = giveItem('pill_qi'); laceWith(t, giveItem('gu', { growth: 100, tox: 40 })); applyLace(p, t, 'gift'); S.day += 5; eatStash(p); Math.random = () => 0.999; S.day++; runCommand(p, 'tribute', 'gu'); S.day++; runCommand(p, 'scout', 'gu'); Math.random = r0; return guBound(p) && condSev(p, 'injured') === 2 && cultGap(p) === 2 - (npcLevel(p) - 1); })() }}
- **Love Gu**: at level three, put a [[item:mihun_flower]] in the gu jar's input slot; the night the jar is opened, a Golden Silkworm Gu eats it and is refined into a pair of [[item:love_gu]] that drop into the output slot (the Ghost Market now and then has them ready-made). It goes into food the same way: when a grown woman eats it, her affinity is locked at the top and her dealings with you never do you the slightest harm; if a man or a child eats it, the gu won't take them and dies uselessly in the belly. A Love Gu binds to only one person in your life; once it has claimed someone, you can never lace one in again. But the mother gu sits in your own heart: if she dies, you die too.{{! (() => { fresh('normal', 'gu'); S.cult.lv = 2; S.tech.gumaster = 3; const m = newPerson('xian', { sex: 'm' }), p = newPerson('xian', { sex: 'f', portrait: 'xian_spy' }); const r0 = Math.random; Math.random = () => 0.99; const a = giveItem('pill_qi'); laceWith(a, giveItem('love_gu')); applyLace(m, a, 'gift'); S.day += 5; eatStash(m); const man = !m.loveGu && !S.loveGu; const b = giveItem('pill_qi'); laceWith(b, giveItem('love_gu')); applyLace(p, b, 'gift'); S.day += 5; eatStash(p); const again = !!laceWith(giveItem('pill_qi'), giveItem('love_gu')); Math.random = r0; remember(p, '_', -80); const locked = p.aff === 100; die(p, '_'); return man && again && locked && S.over && S.over.cause === 'lovegu'; })() }}
- **Enforcement Hall people**: if someone from the Enforcement Hall eats your gu, they may notice whether or not it takes hold, and your attention jumps by a big chunk. What happens after that… find out for yourself.
- **Gu-bound, enthralled and love gu are three different things**: gu-bound means they ate your gu and obey you for fear of it eating their heart; enthralled means a soul brand has been planted in their sea of consciousness and their mind is yours to steer; love gu means their heart belongs to you. Cards on the "People" tab are marked "Gu-bound", "Enthralled" and "Love Gu" respectively.

## Picking Up Know-how

Everyone in the servants' quarter knows a few tricks of some trade: alchemists and physicians know recipes and how to treat wounds, smiths know the forge fire, thugs and fences know the shady side of business, old folk, monks and priests know karma, traveling merchants know prices and where goods come from. For anyone you've met once, the "People" tab lists which trades they seem to know about (just the trade, not what they know), and you can ask them about each one in turn; you can only ask the same person once a day, and it costs some focus. What you learn is written down in the Hearsay log in your "Files". There are {{ loreAll().length }} pieces of know-how in all; they're composed on the spot from the game's data, so like this guide they match the code.{{! loreAll().every(t => !/undefined|NaN/.test(t.text) && LORE_TIER[t.tier]) }}

- **Whether they'll tell you** depends on three things: the times (the higher the difficulty, the tighter-lipped people are), how much the know-how is worth ({{ LORE_TIER.low }} / {{ LORE_TIER.mid }} / {{ LORE_TIER.high }}, with shady business a notch higher still), and their rapport with you. Someone hostile to you won't say a word.
- **Paying for it**: when your rapport isn't good enough, only {{ LORE_TIER.high }} and shady know-how is for sale, at a price that depends on how greedy they are and how far short of the rapport you fall; law-abiding people won't sell know-how that hurts others even for money, but thugs and fences don't care.{{! (() => { fresh(); const p = S.people.thug; p.aff = 0; return loreOffer(p, { tier: 'low', evil: false, id: '_' }).kind !== 'sell' && loreOffer(p, { tier: 'high', evil: true, id: '_' }).kind === 'sell'; })() }}

Take a traveling merchant of middling greed who doesn't care much for the rules:

{{ T.lore() }}

## Named Characters

Besides the few who are in the servants' quarter from the start, the people below will turn up as time goes on (arrival days are approximate, and it takes some luck to run into them):

{{ T.cast() }}
