# The Enforcement Hall and inspections

[Back to contents](README.md)

## Attention

Once the Enforcement Hall attention in the top bar reaches **{{ T.probe.heatLimit() }}**, you're arrested (a protective talisman gets you off once).

**What raises it**:

- Immortal Sect contraband or Demon Sect banned drugs sitting in the display case (it goes up every night, and the more you display the faster it climbs); if a passing overseer or a customer spots them, they may report you too.
- Doing business with Immortal Sect people; selling Demon Sect banned drugs; buying Immortal Sect contraband.
- Stolen goods you sold being recognised by their original owner.
- Going to the Ghost Market when it isn't a market night.
- [[upgrade:hijack]] occasionally being found out.
- A failed bribe, lacing that gets spotted, a killing that's witnessed, mind control that's seen through.

**What lowers it**: it drains a little every night on its own, faster the higher your Demon Sect reputation; an inspection that turns up nothing knocks it down a lot; secretly reporting wanted criminals and moles to the Enforcement Hall also takes some off.

## Inspections

- The higher your attention, the more often inspectors come; difficulty, the day of the week, the war and the landlord's attitude all shift the frequency too. If someone you've befriended has eyes and ears in the Hall, they'll tip you off the night before.
- Inspectors go through the storeroom, the display case and the floor; the [[upgrade:hidden]] and the counter aren't searched. Contraband in the display case is always found; anywhere else, not necessarily.
- Contraband or stolen goods they find are confiscated and you're fined, and your attention goes up on top of that; not being able to pay the fine is worse.

## Bribes

Before the inspectors come through the door you can pay to make it go away. The price rises with attention: {{ T.probe.bribe(0) }} spirit stones at zero attention, {{ T.probe.bribe(1) - T.probe.bribe(0) }} more for each point of attention, and {{ T.probe.bribe(50) }} spirit stones at {{ 50 }} attention.

Enforcement Hall inspectors, conscription officers and the like each have their own greed and their own scruples: bribes come in three tiers, each with its odds shown. Pay enough and the rules go soft; pay too little and they take it as an insult, and your attention goes up instead. Honest officials charge a lot; the ones used to taking get easier to deal with over time.

## Contraband

- **Immortal Sect contraband** and **Demon Sect banned drugs** are marked in the [Goods catalogue](items.md); keep them out of the display case.
- Stolen goods ([[dealer:ghost]] buys them) cool off after a few nights — unless the original owner is tracking them by the spirit-sense brand. [[tech:erase]] can wipe the brand.
