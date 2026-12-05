# Running the shop

[Back to contents](README.md)

## How a day goes

1. **Morning**: on rent day, rent is collected first; the Peddler's stock, the market and the Ghost Market's wares all turn over first thing.
2. **Daytime, doors open**: customers come to buy, to sell, or to have you appraise something. One customer can go through several items in a single visit.
3. **Closing up**: at night you can go scavenging, visit the Ghost Market, or go into seclusion.
4. **Night**: your equipment runs in the order set in the "Workshop", using up power; you meditate and rest, and your stamina and focus recover.

## Rent

- The first term's rent is due on day {{ T.probe.firstRentDay() }}, then a new term every {{ T.probe.rentEvery() }} days, each one higher than the last. On [[diff:normal]] difficulty:

{{ T.rents(10) }}

- When rent falls due and you have enough spirit stones on hand, it's paid automatically. If you can't pay, the debt grows to {{ T.probe.rentGrace().mul }}× and you get a grace period of {{ T.probe.rentGrace().days }} days; still can't pay when it runs out, and you're Evicted.{{! (() => { fresh(); S.stones = 0; S.flags.savior = 0; S.day = S.rentDue; rentCheck(); for (let i = 0; i < 9 && !S.over; i++) { S.day++; rentCheck(); } return S.over && S.over.title === '扫地出门'; })() }}
- The landlord may change hands, and the story can change the rent too (helping Steward Qian fence stolen goods earns you a discount; offend the wrong people and the rent goes up).

## Customers and the display case

- About **{{ T.probe.customers() }}** customers come in each day. [[upgrade:sign]] brings in one more{{! (() => { const a = T.probe.customers(); fresh(); itemsIn('display').forEach(destroyItem); S.upgrades.sign = true; return customerCount() === a + 1; })() }}, and the more valuable the goods in your display case, the more people come.
- **The display case decides who walks in**: put one item out and {{ pct(displayPull(1)) }} of customers come because of it; the more you display, the higher that goes, up to {{ pct(displayPull(99)) }}. People drawn in by your goods are more patient, carry bigger budgets and are willing to pay more.
- Which goods draw which faction: see the categories in the [Goods catalogue](items.md); each faction's tastes are in [People and cliques](people.md).
- Putting [[item:yao_core]] or [[item:beast_hide]] on display offends the Yao. Displaying Immortal Sect contraband or Demon Sect banned drugs draws the Enforcement Hall (see [The Enforcement Hall and inspections](law.md)).

## Haggling and appraisal

- What a customer offers depends on the item's base price, the current market, your reputation with their faction, their rapport with you, and the difficulty's price multiplier. Ask too much and they'll counteroffer or storm out; the screen shows the odds of a deal, a counteroffer and a storm-out.
- **How many they want** is stated in what they came for. Things that are gone once used — pills, spirit drinks, talismans, spirit materials — they often want two or three of, up to {{ wantNeedMax('consume') }}; craftsmen such as blacksmiths, alchemists, talisman makers and gu breeders often come for materials of their trade, up to {{ wantNeedMax('craft') }}; durable things like artifacts and curios, usually one, at most {{ wantNeedMax('gear') }}; something they've set their heart on, something they came in for from the display case, or medicine for an injury — just one. Goods that suit them but aren't what they came for fetch only {{ pct(SIDE_BUY) }}, and they'll take at most {{ SIDE_MAX }} of those on the side. Once they have as many as they want, anything more you put on the trade tray they only take as surplus stock at a lowball price, {{ pct(EXTRA_BUY) }}, though never below what the Peddler would pay.{{! wantNeedMax('gear') === 2 && EXTRA_BUY < SIDE_BUY }}
- **The total never exceeds what's in their purse**. Once the price passes {{ pct(PURSE_EASY) }} of the purse they grow more and more reluctant; if they can't afford it, they'll counter with at most {{ pct(PURSE_OFFER) }} of the purse.
- **Urgent needs don't haggle much**: someone injured or poisoned who sees the right medicine pays {{ pct(CURE_MUL) }} more for each level of severity; the same goes for something they've set their heart on, or the next hit their addiction is screaming for — even at a steep price they're unlikely to storm out. Sellers desperate to dump stolen goods or contraband, and people who are wanted or out of options, can't afford to bargain either.
- **People at your mercy** — gu-bound by your gu, carrying your soul brand in their sea of consciousness, or claimed by a love gu keyed to you — accept any price, though they can't pay what isn't in their purse; nor do they dare point out flaws in the goods to your face.
- **The four auto-quotes** are worked out for the customer in front of you: Discount and Fair follow the price they consider fair; Small profit is the highest price at which they storm out less than one time in a hundred; Fleece is the price at which roughly one in ten walks out; none of them exceeds what they can actually pay. The less patience they have left, the more easily the same price sets them off; moving the price by a single spirit stone only shifts the three odds a little.{{! PRESET_SAFE < 0.01 && PRESET_BOLD >= 0.08 && PRESET_BOLD <= 0.1 }}
- When you're buying, the seller lies too: shoddy goods, fakes and stolen goods all get talked up as fine wares. **Appraising** (with a demon-revealing mirror) sees through to quality and authenticity; the better the mirror, the deeper it sees.
- Appraising for others earns a fee; [[upgrade:master]] doubles the fee, and makes your lies harder to catch.
- A fake can be sold as genuine, or honestly for what it is. A buyer with a sharp enough eye may see through it on the spot, or find out after getting home and come back to settle accounts with you.

## Stamina and focus

Nearly everything costs stamina and focus; you get them back by meditating and resting at night. You recover less on nights spent in seclusion, and less while injured.

A good night's rest restores about {{ (fresh(), S.vit.st = 0, S.vit.sp = 0, restNight(), S.vit.st) }} stamina and {{ S.vit.sp }} focus; building a [[upgrade:quiet]] adds {{ (() => { fresh(); S.upgrades.quiet = true; S.vit.st = 0; restNight(); const a = S.vit.st; fresh(); S.vit.st = 0; restNight(); return a - S.vit.st; })() }} more.

{{ T.actions() }}

Things you can take to restore your strength (the better the quality, the more they restore: potency ×(0.6 + quality/125), so Mid quality is full strength, quality 15 gives ×{{ potency({ id: 'pill_qi', q: 15 }) }} and quality 95 gives ×{{ potency({ id: 'pill_qi', q: 95 }) }}; passed-off goods count at their true quality):

{{ T.restores() }}

## The Peddler

The Peddler brings a fresh batch of goods every day. Below are base prices; the actual price adds the difficulty markup, the day's market and the war on top, and high Demon Sect reputation earns a discount; some goods he'll only sell once your Demon Sect reputation is high enough.

{{ T.supply() }}

The Peddler buys your goods too, but pays only about {{ pct((() => { fresh(); const it = makeItem('iron_ingot', { q: 60 }); autoPlace(it); const v = trueValue(it), before = S.stones; sellToBroker(it); return (S.stones - before) / v; })(), 0) }} of their value — that's the price of convenience. Dismantling equipment refunds only {{ pct((() => { fresh(); const m = addMachine('furnace'), before = S.stones; removeMachine(m); return (S.stones - before) / MACHINES.furnace.price; })()) }} of its price.

## Expansions

{{ T.upgrades() }}

## The Ghost Market and wholesale

After closing you can visit these three places to buy and sell in bulk. On every **{{ (() => { fresh(); for (let d = 1; d <= WEEK_LEN; d++) { S.day = d; if (isGhostNight()) return weekdayOf(d).name; } })() }}**, the Ghost Market has more goods, and going there doesn't draw the Enforcement Hall's attention.

{{ T.dealers() }}

The Sect Wholesaler will only do business with you once your Demon Sect reputation is high enough, or you've built up merit with the Demon Sect.
