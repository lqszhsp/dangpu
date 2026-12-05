# Wounds, poison, healers and death

[Back to contents](README.md)

## Three conditions

{{ T.conds() }}

- **How you get them**: danger while scavenging, coming to blows, a crushing tournament defeat, being cornered in an alley and poisoned, a failed breakthrough.
- **Effects**: you're at a disadvantage in duels, fights and scavenging; [[cond:injured]] means you recover less at night, [[cond:poisoned]] drains stamina and focus every night, and [[cond:deviation]] stalls your cultivation, dooms every breakthrough and makes your lies easier to see through.
- When stamina or focus hits bottom you're also [[cond:exhausted]], which hurts you in duels too; one night's rest clears it.

## You can die

- Once [[cond:injured]] reaches level three ({{ CONDS.injured.grade[2] }}) or [[cond:poisoned]] reaches level three ({{ CONDS.poisoned.grade[2] }}), there's a chance each night that you breathe your last; take one more level on top of level three and you die on the spot.{{! (() => { fresh(); S.flags.savior = 0; addCond('me', 'injured', 3); addCond('me', 'injured', 1); return S.over && S.over.title === '伤重不治'; })() }}
- If you go untreated and just tough it out: waiting out {{ CONDS.injured.grade[2] }} until it eases on its own ({{ CONDS.injured.heal * 3 }} nights), you fail to pull through about **{{ pct(T.probe.deathRate('injured', 3, CONDS.injured.heal * 3)) }}** of the time; {{ CONDS.poisoned.grade[2] }} never gets better by itself, and after toughing it out for {{ CONDS.poisoned.worsen * 5 }} nights, about **{{ pct(T.probe.deathRate('poisoned', 3, CONDS.poisoned.worsen * 5)) }}** of the time the poison kills you.
- When you're badly hurt or at death's door, risky options spell out the consequences ("one more wound and you'll be at death's door", "one more wound will kill you") — read them before you tap.
- If you have a protective talisman, someone drags you back from death's door and you drop back to level two.{{! (() => { fresh(); S.flags.savior = 1; addCond('me', 'injured', 3); addCond('me', 'injured', 1); return !S.over && condSev('me', 'injured') === 2 && S.flags.savior === 0; })() }}

## Treatment

Tap your wounds and poisons on the top bar to open **See a Healer**: it lists the medicine you have on hand that treats your conditions (take it directly), and the healers you've met.

### Medicine on hand

{{ Object.entries(CONDS).map(([k, c]) => `**${ref('cond', k)}**: ${list(c.cure.map(id => ref('item', id)))}`).join('; ') }}.

Potency depends on quality: **Low** (below quality {{ CURE_GRADES[1][0] }}) removes just one level, **Mid** removes two, **High** (quality {{ CURE_GRADES[0][0] }} and up) cures it outright — a wound at death's door takes three Low pills in a row. Passed-off medicine counts at its true quality.{{! (() => { fresh(); addCond('me', 'injured', 3); consume(makeItem('vine_fruit', { q: 20 })); const a = condSev('me', 'injured'); consume(makeItem('vine_fruit', { q: 50 })); const b = condSev('me', 'injured'); addCond('me', 'injured', 3); consume(makeItem('vine_fruit', { q: 70 })); return a === 2 && b === 0 && condSev('me', 'injured') === 0; })() }} {{ CONDS.deviation.name }} calls for spirit water of high enough purity (the kind washed in a [[machine:pool]]).{{! (() => { fresh(); addCond('me', 'deviation', 1); return cureBy(makeItem('water', { purity: 98 })) == null && cureBy(makeItem('water', { purity: 99.5 })) === 'deviation'; })() }}

[[item:vine_fruit]] is grown in a [[machine:yaopot]], [[item:pill_blood]] and [[item:pill_qi]] are refined in a [[machine:danlu]], and [[item:herb_blood]] is grown in a [[machine:herbbed]]; the Peddler and the Ghost Market often carry them too (see [Equipment and recipes](production.md) and [Running the shop](shop.md)). Before heading into danger while already hurt, it's best to keep one or two on you.

### Healers

Once you've met someone with medical skill (they've been to your shop), you can **consult** them on the "People" page, or reach them through the wounds and poisons on the top bar. If you haven't met a healer, all you have is the medicine on hand, or rest.

{{ T.healers() }}

The fee depends on the total levels of the conditions on you that they can treat; the better your rapport, the cheaper it is, and the greedy ask for more. Only offending the healer personally (rapport down to Hostile) makes them refuse you; your reputation, good or bad, isn't held against you.{{! (() => { fresh(); const id = 'shen_suxin'; startStory(id, id, 'meet', 99); const p = S.people[id]; p.visits = 1; p.aff = 0; addCond('me', 'injured', 2); S.fate.infamy = 10; const ok = !healBlock(p); p.aff = -60; return ok && !!healBlock(p); })() }} Taking {{ CONDS.injured.grade[2] }} as an example:

{{ T.healFees(Object.keys(CAST).filter(k => CAST[k].healer)) }}

## Characters get hurt, fall ill and die too

- Genuine medicine sold or given to a character (not a fake, not laced with anything harmful) immediately treats their matching condition, by as many levels as its quality allows; injured or poisoned people who come into the shop are mostly there to buy medicine. Cards on the "People" page mark who's hurt; open one, and if you have the right medicine there's a "Treat their wounds" option.{{! (() => { fresh(); const p = Object.values(S.people)[0]; addCond(p, 'injured', 2); npcCure(p, makeItem('vine_fruit', { q: 60 })); return !condSev(p, 'injured'); })() }}
- When the poison flares up in a character, they go looking for a doctor on their own; if they can't find one, the poison kills them. Characters at {{ CONDS.injured.grade[2] }} also have a chance each night of succumbing to their wounds.
- An addict who's cut off will kick the habit after a rough stretch; as long as someone keeps supplying them, they just keep wasting away.
