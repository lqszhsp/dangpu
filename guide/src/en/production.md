# Equipment and recipes

[Back to contents](README.md)

The equipment in the back yard is loaded during the day and fired at night. Every piece uses power each night, and also your stamina and focus (if you have laborers in the back yard, they take the stamina share off your hands).

## Power

- The spirit-gathering array supplies {{ ARRAY_BASE_POWER }} power every night on its own; [[upgrade:hijack]] adds {{ (() => { fresh(); const a = powerSupply(); S.upgrades.hijack = true; return powerSupply() - a; })() }} more, and [[upgrade:vein]] adds {{ (() => { fresh(); const a = powerSupply(); S.upgrades.vein = true; return powerSupply() - a; })() }}.
- Any shortfall is drawn from the [[item:spirit_crystal]] in the power slots; each crystal charges at most {{ CRYSTAL_CAP }} power.
- Equipment that doesn't get enough power sits idle that night, so in the "Workshop" order, put what matters most first.

## Equipment

Prices are for [[diff:normal]] difficulty (other difficulties add a markup; see [Starts and difficulty](start.md)).

{{ T.machines('normal') }}

## Tested recipes

Every row in the table below comes from actually loading and firing the equipment in a freshly started game: ingredients at middling quality, with no bonuses from techniques or seclusion.

{{ T.recipes([
  ['furnace', [['iron_ore', 2]]],
  ['furnace', [['scrap_sword', 1]]],
  ['forge', [['iron_ingot', 3]], { mods: [['jade_slip', 1]] }],
  ['dihuo', [['iron_ore', 6]]],
  ['danlu', [['herb_dew', 2]]],
  ['danlu', [['herb_blood', 1], ['yao_core', 1]]],
  ['danlu', [['herb_blood', 2], ['yao_core', 1], ['herb_dew', 1]], { mods: [['pill_recipe', 1]] }],
  ['danlu', [['spirit_fruit', 2], ['herb_blood', 1]], { tech: { alchemy: 1 } }],
  ['danlu', [['yao_core', 1], ['blood_essence', 2], ['herb_blood', 1]], { tech: { alchemy: 2 } }],
  ['danlu', [['mihun_flower', 2]]],
  ['pool', [['water', 1, { purity: 60 }], ['filter_sand', 1]]],
  ['pool', [['water', 1, { purity: 98 }], ['spirit_sand', 1]]],
  ['spring', []],
  ['winejar', [['spirit_fruit', 2], ['yeast', 1]], { nights: 2 }],
  ['soulfurnace', [['soul_wisp', 3]]],
  ['soulfurnace', [['soul_grudge', 1]]],
  ['coffin', [['corpse', 1], ['soul_pearl', 1]], { nights: 2 }],
  ['puppetbench', [['iron_ingot', 2], ['soul_pearl', 1]], { mods: [['puppet_scroll', 1]] }],
  ['fudesk', [['fu_paper', 1], ['cinnabar', 1]]],
  ['silkrack', [['silk_seed', 1], ['spirit_fruit', 2]]],
]) }}

A few more depend on raising or growing, and take several nights before you see results:

- **[[machine:herbbed]]**: plant [[item:herb_seed]] and it grows into [[item:herb_blood]] or [[item:herb_dew]]; fast in spring and summer, slow in winter (see [Calendar and war](calendar.md)).
- **[[machine:yaopot]]**: [[item:mihun_seed]] grows into [[item:mihun_flower]]; [[item:vine_seed]] only grows if fed [[item:bones]] or a [[item:corpse]], and bears [[item:vine_fruit]] — a fine medicine for wounds.
- **[[machine:gupot]]**: three slots in a row — the input slot takes [[item:bones]], the gu slot raises [[item:gu]] and hatches [[item:gu_egg]], and the output slot collects freshly laid eggs and the [[item:gu_venom]] they spit up. Whether the jar is left open or sealed changes everything about raising them:
  - **Open jar, fed**: an egg hatches in one night; a young gu eats one bone a night as it grows, and once fully grown becomes a Golden Silkworm Gu; two adult gu may lay an egg, which drops into the output slot — move it back to the gu slot if you want it hatched. A Myriad Venom Gu or the Gu King also eats one bone a night and spits up gu venom (the Myriad Venom Gu {{ pct(GU_VENOM[2]) }} of the time, the Gu King every night).
  - **Sealed jar, fighting**: no feeding, no hatching; each night the fiercest gu devours the weakest, taking {{ pct(GU_DEVOUR_TOX) }} of its toxicity, and everything the victim had devoured counts toward its own tally too. Once it has devoured {{ GU_STAGES[2].eat }} it becomes a **Myriad Venom Gu**; at {{ GU_STAGES[3].eat }}, a **Gu King**; each transformation spits up a dose of gu venom. Raise two Myriad Venom Gu, seal them in one jar, and the winner can be crowned in a single night.
  - A Golden Silkworm Gu with toxicity sixty is worth about {{ (fresh(), rawValue(makeItem('gu', { growth: 100, tox: 60 }))) }}; a Myriad Venom Gu of the same toxicity {{ (fresh(), rawValue(makeItem('gu', { growth: 100, tox: 60, eat: GU_STAGES[2].eat }))) }}, and a Gu King {{ (fresh(), rawValue(makeItem('gu', { growth: 100, tox: 60, eat: GU_STAGES[3].eat }))) }}; feeding young gu to a Golden Silkworm Gu is the best deal. Gu venom is a Demon Sect banned drug; the Ghost Market buys it, and before a tournament you can use it to drug someone.
- **[[machine:pen]]**: a [[item:treasure_rat]] brings things back at night; a [[item:gold_bug]] eats scrap iron and spits out [[item:spirit_sand]]; feeding them [[item:beast_feed]] makes them grow faster.
- In the beast pen's feed slot and the gu jar's input slot, feed of the same kind stacks in one slot, up to {{ MACHINES.pen.feedStack }} portions; every portion in the stack still keeps its own quality, the oldest one is eaten first, and anything taken out comes out as it went in.
- **[[machine:forgery]]**: makes goods "aged and improved", or copies a sample (you have to learn how first; see techniques below).
- **[[machine:puppet]]**: minds a stall for you at night and sells goods, putting the money in its cash box.

## Techniques and manuals

Each level of a technique improves what its equipment turns out, and some add an extra batch; every technique goes up to level four. Manuals must be read in order. Levels one and two are sold by the Peddler, who only sells you the next level once your Demon Sect reputation is high enough; levels three and four aren't sold even at the Ghost Market and come through merit or luck:

- **Merit exchange**: on the Peddler's "Merit" tab, trade merit with the matching side for manuals (only the level you can read right now is on offer).
- **Taught by an expert**: once an expert listed in the table has enough rapport with you (affinity {{ G.TEACH_AFF[0] }} for level three, {{ G.TEACH_AFF[1] }} for level four) and their own affair is settled, they'll turn up at your door a few days later with a handwritten copy; offer a tutor's fee of {{ G.TEACH_FEE * 100 }}% of the manual's price, or simply thank them, and you learn it on the spot. They won't come if you haven't learned the previous level yet, and won't bother if you've already learned it elsewhere; if you're busy you can ask them to come back another day.
- **Found while scavenging**: each find has a {{ G.SCROLL_FIND * 100 }}% chance of being a higher-level manual you're missing — but only for the techniques that location has: {{ G.LOCATIONS.map(l => `${ref('loc', l.id)} (${list(l.scrolls.map(t => ref('tech', t)))})`).join('; ') }}.
- **Good deeds repaid**: when someone you once helped makes good, the lavish gift they bring may be a manual you're missing.

Treasures (base value {{ G.DEEP_MARK_BASE }} or more) carry a deep brand from their former owner, up to level four, and only level four [[tech:erase]] can wipe it off.

{{ T.techs() }}

## Seclusion

After closing you can go into **seclusion**: that night you tend the fires yourself, the [[machine:dihuo]] can refine [[item:xuan_essence]] into a [[item:god_blank]], every furnace turns out finer work, and your cultivation rises; the price is that you recover less stamina and focus.{{! (() => { const a = T.craft('dihuo', [['xuan_essence', 4]], { retreat: true }); return a.out.some(([id]) => id === 'god_blank'); })() }}
