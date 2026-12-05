# Demon Sect Pawnshop: Of Dubious Origin — Guide

**English** · [Chinese version](../README.md)

You've opened a pawnshop in the servants' quarter of the Blood Fiend Sect, a demonic sect. The rent goes up every term; save enough spirit stones to buy the shop deed and you win. Until then, don't get hauled off by the Enforcement Hall, don't get evicted for unpaid rent, and don't get yourself killed.

> Every number, name and recipe in this guide is pulled out of the game code by a program and checked against it: change the code and the guide has to be regenerated, and anything that no longer matches gets caught by the check. So what you read here is the game as it is right now.

## How to win

- On normal difficulty the shop deed costs **{{ deedPrice() }} spirit stones** (other difficulties: see [Starts and difficulty](start.md)). Help the right people in the story and the deed gets cheaper.
- The moment you buy the deed, the transfer fees sweep away whatever stones you have left along with every piece of stock in the shop: the shop is yours, and you're flat broke. {{! (fresh(), S.stones = deedPrice() + 500, buyDeed(), S.over && S.over.win && S.stones === 0) }}

## How to lose

| Ending | How it happens |
| --- | --- |
| **Arrested** | Enforcement Hall attention reaches {{ T.probe.heatLimit() }} (see [The Enforcement Hall and inspections](law.md)) |
| **Evicted** | You can't pay the rent, and still can't after a grace period of {{ T.probe.rentGrace().days }} days (see [Running the shop](shop.md)) |
| **Died of wounds / Died of poison** | [[cond:injured]] or [[cond:poisoned]] reaching level three proves fatal (see [Wounds, poison, healers and death](health.md)) |

A protective talisman in hand gets you out of any one of these, once. You get one when someone you helped makes good and comes back to repay you (see [People and cliques](people.md)).

## Contents

| Page | What it covers |
| --- | --- |
| [Starts and difficulty](start.md) | The four difficulties, and what each of the eleven starts gives you |
| [Running the shop](shop.md) | How a day goes: rent, customers, the display case, haggling, stamina and focus, the Peddler, expansions, the Ghost Market |
| [Equipment and recipes](production.md) | Price and running costs of every piece of equipment, tested recipes, technique manuals |
| [Scavenging, cultivation and tournaments](adventure.md) | The five scavenging spots, realms and breakthroughs, the Outer Disciple Contest and the Grand Sect Tournament |
| [Wounds, poison, healers and death](health.md) | How injury, poison and Qi Deviation come and go, healers and their fees, how deadly things are |
| [People and cliques](people.md) | The races, the four great cliques, affinity, lacing and mind control, virtue, every named character |
| [The Enforcement Hall and inspections](law.md) | Attention, inspections, bribes, contraband |
| [Calendar and war](calendar.md) | Weekdays, seasons, festivals, the five stages of war |
| [Goods catalogue](items.md) | Base price, size, contraband and lacing marks for every item |

## Maintaining this guide

The sources are in `guide/src/` (Chinese) and `guide/src/en/` (English); the generated guide is in `guide/` and `guide/en/`. After changing a source file or the game code:

- `node tools/guide/guide.mjs build` regenerates both languages
- `node tools/guide/guide.mjs check` checks both languages against the code: that everything referenced exists, that the assertions hold, that the generated pages match the code, and that any start, equipment, place, condition, character or item newly added to the code has been written into the guide
- `node tools/guide/guide.mjs missing` lists the in-game names and descriptions that still need an English translation

Translations of in-game names and descriptions live in `tools/guide/en.json`; the English terminology is in `tools/guide/en-terms.md`. The template syntax is explained at the top of `tools/guide/guide.mjs`.
