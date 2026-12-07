# Demon Sect Pawnshop: Of Dubious Origin

**English** · [简体中文](开发说明.md)

A xianxia pawnshop-management browser game. Mortals, the Immortal Sect, the Demon Sect and the Yao are at war, and you run a pawnshop in the servants' quarter of the demonic Blood Fiend Sect (血煞宗). The rent goes up every seven days. Save enough spirit stones to buy the shop deed and you win, except that the transfer fees scrape away whatever stones and goods you have left. You lose if the Enforcement Hall's attention reaches 100, the rent goes overdue, or wounds or poison kill you.

The mechanics are taken from *Probably Stolen* (深空当铺) rather than the usual buy-low, sell-high pawnshop template. It's plain HTML + JS + SVG, with no dependencies and no build step.

**The player guide** lives in [guide/en/](../guide/en/README.md). It covers getting started, running the shop, recipes, scavenging and cultivation, wounds, poison and healers, people and cliques, the Enforcement Hall, seasons and war, and the item catalogue. `tools/guide/guide.mjs` pulls every number, name and recipe in the guide from the code and checks it against the code. Recipes are verified by actually firing up a furnace. After changing game code or `guide/src/`, run `node tools/guide/guide.mjs build`. `check` blocks guide text that no longer matches the code, and the `cast.mjs ready` pre-release check runs it too.

**Asking about the trade** (打听门道, `js/lore.js`): people in the servants' quarter know some of the guide's know-how, depending on who they are. That's judged by faction, title and trade words in their life story, and healers are recognised separately. The topics are recipes, sources, scavenging spots, merit exchange, treating wounds, cultivation, the Enforcement Hall, shady business, karma and market prices. There are forty-odd tips in all, and their content is generated on the fly from game data. The People page (「人物」) shows which trades each person you've met knows about. You can ask them once per person per day. Whether they'll talk depends on difficulty, the weight of the tip (Ordinary / Valuable / Closely Guarded, with shady tips weighted extra) and your rapport. Without enough rapport they'll only sell the Closely Guarded and shady tips, and law-abiding people won't sell tips that hurt others. Whatever you learn goes into the hearsay log (见闻录) in your dossier.

**Material tiers and reachability**: low-tier goods can be bought (from the Peddler, the Ghost Market, the Rogue Cultivators' League or the Sect Wholesaler) or scavenged in low-risk places. Mid-tier goods mean scavenging somewhere dangerous: Essence Blood and Taiqing Talismans at the Ancient Battlefield, Yao Cores in the Demon Caves (万魔窟外围). High-tier goods come from merit (Demon Sect merit buys Living Souls and Cultivator's Remains) and lucky breaks. Merit only buys mid- and high-tier goods (base price 60 or more), and most of them can't be bought outside for any money. What merit buys overlaps by at most one item with each other source (the Peddler, the Ghost Market and so on). `node tools/playtest/behaviors.mjs --check` runs a simulated player who sticks to legitimate channels: buying, scavenging, merit and crafting at their own equipment, with no customers selling to them, no killing and no story windfalls. It makes every recipe, lacing, bottling, seal, brand erasure, soul brand and breakthrough at least once. It also checks that the equipment each start comes with can get going on purchases and low-risk scavenging alone. `cast.mjs ready` runs this too. To audit what actually happened in test runs, use `node tools/playtest/behaviors.mjs <结果目录>` (a results directory). It reports whether the materials were ever all on hand, how many nights offered the chance, how many times each thing was made, and what was missing most often.

## Running

Open `index.html` directly in a browser (`file://` works). Progress is saved to `localStorage` every morning.

The UI has two layouts and switches between them automatically based on the screen:
- **Widescreen** (desktop, tablet landscape, phone landscape): 1280 wide. The height flexes between 740 and 960 to fit the screen, and any extra height goes to the scene, the side panel and the storeroom. The scene fills the left two rows. The counter window floats over the lower half of the scene, but only when there's a customer or at night.
- **Portrait** (phone, tablet portrait): 480 wide (phone) or 640 wide (tablet). The scene fills the screen and the top bar floats over it. The menu is a tight column of round buttons in the top-left corner: Storeroom · Display · Workshop · People · More · Close Up (「库房 · 陈列 · 工坊 · 人物 · 更多 · 打烊」). The storeroom or the current page sits on the left and the counter window on the right. Each takes the full width if there's room, and gives up the left column only when the screen is short enough that it would run into the menu. Width and height follow the content, never taller than half the picture, so the customer stays in frame from head to waist. If the windows don't fit side by side they overlap, and tapping the covered part brings it to the front. The customer's nameplate is at the top right. What they say appears as a white subtitle in the middle of the picture, with item names, categories and quantities in gold. Long speech is split into pages: tap the subtitle for the next one (▼ means there's more).

To open the door or call the next customer, tap the shop door in the picture. To close up in widescreen, tap the closed sign hanging on the right-hand door leaf (the wooden sign is painted into the background). In portrait, tap Close Up (「打烊」) in the menu. The counter window doesn't pop up before you open or while nobody is at the counter.

Handling items works the same everywhere (display case, storeroom, floor, equipment, trade tray…):
- Tap an item to select it, and its detail card pops up at once. Everything you can do with it is on the card: put it on the trade tray, put it on display, put it in equipment, take it, sell it to the Peddler, throw it away, and so on. Tap the same item again, or an empty slot or an empty part of the picture, to close the card and deselect.
- Press and drag to move things. Dragging over a covered window brings it to the front, and hovering over a menu button switches to that page. Releasing somewhere the item won't fit cancels the move, and the item flies back.
- In a beast pen's feed slots and a gu jar's input slots, feed of the same kind stacks in one slot (×N in the bottom-right corner, at most ten per slot). Each unit in a stack still remembers its own quality and comes back out unchanged. A drag takes the top unit. The detail card has 「全部放进」 (put in everything of that kind from the same place) and 「整摞收回库房」 (return the whole stack to the storeroom).
- When incoming goods don't fit (purchases, gifts, scavenging hauls, stock from the Peddler…), the storeroom and floor are tidied automatically first: large items go in first, and as much as possible goes into the storeroom. Whatever still doesn't fit is held **in hand**, shown in an extra row above the storeroom. Drag it into an empty space, or tap it and take it, display it, put it in equipment, sell it to the Peddler or throw it away to make room. Until your hands are empty you can't open the door, call a customer, close up, go out or meditate. The 「整理」 (Tidy) button on top of the storeroom works at any time and never pushes storeroom goods onto the floor.
- A selection survives switching to another page, for example to make an offering on the Cliques page. On desktop it works as before: hover for details, click to select, drag and drop.
- Buttons in the trade window show only the action and the odds (e.g. 「神识探查 42%」, Spirit Sense Probe 42%). The cost is in the button's hover tooltip.

The view is the shopkeeper's: you look across your own counter towards the shop door and the street. Customers walk in from the door to the counter, and the counter hides them from the waist down. That goes for buyers, sellers, people asking for help and people telling stories alike. Only those who refuse to deal with you or storm out stand in the doorway (as do the few story scenes written as 'standing at the door'). Night visitors stand outside the door, and customers waiting their turn are dark silhouettes outside.

## GitHub intro page

The home page `README.md` is the English version and `README.zh-CN.md` the Chinese one. Both have a language switch link at the top. If you change one page, change the other to match. The collages on the page are generated by `python3 tools/readme/collage.py`. The cast lineup, moods, item tiers and scavenging locations each come in a Chinese and an English version (`<名>.webp`, `<名>.en.webp`). English labels live in the script's `EN` table, and the script reports any missing ones. The game screenshots on the English page (`<name>.en.webp`: title screen, counter, demon-revealing mirror, phone portrait, ending and shopkeeper profile) are taken by `node tools/readme/shots.mjs`, which stages each scene in headless Firefox and fails if any Chinese is left on screen; add `--zh` to retake the Chinese ones too.

The mood images are high-resolution bust close-ups, `docs/readme/moods/*.webp`. `python3 tools/readme/moods_closeup.py` redraws them with gpt-image using the in-game portraits as reference (locked to sunburst-adobe), keys out the green screen, and adds the dark mist to the Enthralled one. To feature someone else, change `MOODS_CID` in `collage.py`, delete the originals in `art/readme/moods/` in the main checkout and rerun. To redraw a single image, delete just that one. These are showcase images, so the featured character should be a young, good-looking woman.

- The game itself is bilingual. Game logic and saves are always Chinese; `js/i18n.js` translates text into English as it is drawn on the page, using the dictionary `js/i18n/en.js` (Chinese → English). Switching language mid-game or loading an old save just works. The default language is the one the player last picked; otherwise it follows the browser's preferred language (Chinese for `zh*`, English for everything else). `?lang=en` / `?lang=zh` in the URL also sets it. The switch is at the top right of the title screen and in the Records menu (「卷宗」).
- `tools/i18n/i18n.mjs` extracts the dictionary keys from the source: strings, template literals (`${…}` becomes `{0}`, `{1}`…) and Chinese object keys. HTML is split into blocks, and inline tags (`b`, `span`, `img`…) become placeholders together with their content, so the English can reorder them. On the page, anything written through `innerHTML` is translated immediately with the same segmentation, before layout code measures it. Composed strings that don't match a whole key fall back to patterns, sentence and clause splitting and known-prefix segmentation; random passer-by names come from `I18N_EN_NAMES` (surname kept in pinyin, given name in English, written given-first), and Chinese numerals become digits.
- When game text changes, `node tools/i18n/i18n.mjs check` fails on missing translations (`cast.mjs ready` runs it too). `missing` writes the missing keys in batches to `tools/i18n/todo/` with their source context; write the translations to `tools/i18n/done/NNN.json`, check them with `validate.mjs NNN`, then `merge` them into the dictionary. `prune` drops keys no longer in the source. Use the terms in `tools/guide/en-terms.md`; names and descriptions already in `tools/guide/en.json` are filled in automatically.
- `node tools/i18n/cover.mjs` plays a few headless games with random clicks (each ends by forcing one of the four endings, to cover the ending and profile screens) and runs every rendered HTML block, customer line and confirm box through the same translation, listing whatever still contains Chinese — usually a composed string the dictionary can't match; turn it into one template or add a pattern.
- The player guide is bilingual. `guide/src/*.md` builds to `guide/*.md` (Chinese) and `guide/src/en/*.md` to `guide/en/*.md` (English), both with `node tools/guide/guide.mjs build`. In-game names and descriptions are translated in `tools/guide/en.json`, and terminology is set in `tools/guide/en-terms.md`. `check` fails when an English translation is missing, and `missing` lists them.

## Deployment

Only `main` goes live. Merge your branch into `main` first, then dry-run `node tools/deploy.mjs` to see exactly what this release changes. Once you've confirmed it, rerun with `--yes`.

- It packs `index.html`, `css`, `js` and `assets` with `git archive`, uploads them to `/srv/dangpu/releases/<日期-提交>/` (date-commit) on the server, then switches the `current` symlink over. After the switch it requests each script the home page references, and if any one doesn't return 200 it switches back automatically.
- If a file on the live site has content that never appeared anywhere in the repository history (someone bypassed the tool and edited the live site directly), it stops and lists the files. Fetch them and merge them into `main` first.
- `status` shows which version is live and what `main` has on top of it. `list` shows the retained versions. `rollback [version]` switches back in a second.
- **One version, the same in three places**: the local `main`, `origin` (`vps192:/srv/git/dangpu.git`) and `github` (`git@github.com:lqszhsp/dangpu.git`, whose `main` also serves the [GitHub Pages demo](https://lqszhsp.github.io/dangpu/)) hold the same chain of commits. On deploy, `main` is first pushed to both remotes, then uploaded to the live site. If either remote has commits that `main` lacks, it stops and waits for them to be merged before deploying.
- All commits use the GitHub identity `lqszhsp <91576981+lqszhsp@users.noreply.github.com>` (the repository's `user.name` and `user.email` are already set). A different identity makes a different chain of commits, so the tool also stops if the commits to be pushed include another identity.

## Mechanics mapping

| Original mechanic | Our adaptation |
| --- | --- |
| Daily loop: tidy before opening → serve customers by day → scavenge/produce after closing → overnight settlement | Morning → day → night → night report. Equipment only runs while you meditate |
| Offer panel: budget, price factors, accept/reject/leave probabilities | **Trade tray**: a customer brings several goods at once and wants to buy several too. You drag goods onto the tray, tap the goods you'll take, and haggle over one net difference. Odds are shown in three bands (deal / counteroffer / storm out), and they leave when their patience runs out |
| Appraisal: magnify and compare against the manual; fakes and appraisal jobs | The demon-revealing mirror: only the item under appraisal sits on the appraisal bench, and to the naked eye real and fake look identical. The Foundation Pill, Jade Pendant and Bronze Mirror each have four forgery techniques (gold leaf over a wax core, pill patterns carved in afterwards, dyed fake patina, glue-filled breaks, brushed-on glue as fake rust, a knob soldered on later…). A fake uses one or two. The mirror works like a UV lamp, and forged spots fluoresce in it |
| What to do after appraising | Once you know whether it's real, you decide what to tell the customer. Telling the truth earns reputation. Call a genuine piece fake and the owner will usually sell it to you cheap; when buying, you can call it fake to their face to beat down the price. Customers' odds of catching you depend on their demeanour (Guileless / Ordinary / Shrewd / Seasoned, 憨直/寻常/精明/老辣). Mortals are easy to fool and the Immortal Sect is hard. High reputation and the Appraiser's Insight make you more believable. Getting caught on the spot costs reputation, and lies that weren't caught can still come back to haunt you later |
| The display case decides customer types and budgets; customer-mix panel | Display case + 「顾客群体」 (customer mix) forecast. Displaying Yao Cores angers the Yao, and displaying Immortal Sect contraband draws the Enforcement Hall |
| Grid inventory, item sizes | Drag and drop for items from 1×1 to 2×3. Storeroom, floor, hidden compartment, display case and equipment slots are all connected |
| Machine input / output / module slots; full machines overflow into the shop | Refining Furnace, Forging Bench, Alchemy Furnace, Purification Pool, Spirit Spring, Herb Bed, Gu Jar, Spirit Wine Jar. Modules go in module slots, and some equipment overflows onto the floor when full |
| Electricity, batteries, overnight capacity | Base power from the spirit-gathering array (聚灵阵) plus spirit crystals for storage, drawn in workshop order. Illicit Spirit Vein Tap = Power Line Hijack |
| Water purity (Filter Sand caps at 99.01%, high-purity sand passes 99.9%) | Spirit Spring Water's purity sets its value. The Purification Pool gets close to 99.01%, and switching to Pure Spirit Sand washes it all the way to Jade Nectar |
| Rat breeding (weight gain, inheritance) | Gu: they grow by eating bones and turn into golden silkworm gu (金蚕蛊), and they lay eggs that pass on traits and can boost toxicity. The Gu Jar has input, gu and output slots. When the jar is sealed for a gu fight, the fiercest devours the weakest. Three devoured makes a Myriad-Poison Gu (万毒蛊) and eight a Gu King. They're worth more the longer you raise them and spit out Gu Venom every night |
| Brewing, hydroponics | The Spirit Wine Jar is sealed for two nights; the Herb Bed ripens in two nights |
| Vending machine, cash must be collected | The Puppet Stall sells at night, and the takings go into a cash box that you empty by hand |
| Stolen goods sell at a discount and heat fades over time; contraband and police checks | Goods of dubious origin can be traced for a set number of days. Immortal Sect contraband. Enforcement Hall inspections (bribable); the hidden compartment can't be searched |
| Five-faction reputation | Reputation with four factions (Mortals, Immortal Sect, Demon Sect, Yao) + Enforcement Hall attention |
| Reporting wanted criminals: bounty vs. relationships | When a wanted man comes to sell, you can secretly report him. Keep a straight face and haggle and trade as usual. He's taken after he walks out, the bounty arrives later, and you offend his faction |
| Night scavenging: runs left, chances of finds/injury | Forge Scrapyard, Mass Graves, Demon Caves. The basket has limited slots, and the deeper you dig the riskier it gets |
| Rising rent, grace period, eviction, buy-the-shop ending and stats | Steward Qian (钱执事) collects the rent. Two days' grace comes with a 20% penalty. Shop-deed ending and per-run stats. At the end, the run is scored on seven traits (商才 business sense, 仁心 compassion, 眼力 eye, 匠心 craftsmanship, 狠辣 ruthlessness, 胆魄 nerve, 权势 power), drawn as a spider chart with a title, plus a wealth chart and advice for next time (`js/profile.js`) |
| Nine starts, four difficulties | Eleven backgrounds (Servant Apprentice, Spring Water Seller, Fence, Pill Hall Acolyte, Gu Breeder, Corpse Refiner, Scavenger, Beast Tamer, Talisman Scribe, Artificer, Destitute) and four difficulty levels |

## The World: Under the Demon Sect

The servants' quarter isn't a place for fairness. Kindness costs real money. Wrongdoing pays fast but carries risk, and the people who really turn their lives around are the ones who climb.

### The trade tray: one deal, several goods

- A seller brings out one to three goods at a time (more if they're desperate) and often wants to buy something while they're at it. A buyer may also have brought something to unload.
- Drag your goods onto the **trade tray**, tap the goods on the counter you want to take, and haggle over one **net difference** (positive means they pay you, negative means you pay them). Goods they came specifically for go at full price, and how many they want is stated in their request. Consumables like pills and spirit materials often come in twos or threes, craftspeople buying materials for their own trade want more, and artifacts and curios are usually one, two at most. Other suitable goods they'll only take 'on the side', at about 65% and two at most. Anything beyond the quantity they wanted fetches only 50%, though never less than the Peddler's buying price. The total can't exceed their purse. Medicine for their wounds or poison, or something they've been longing for, makes them less fussy about price. People carrying your gu or your soul brand accept any price. The four automatic quotes are computed for the person in front of you: Small profit makes them storm out less than 1% of the time, Fleece about 10%. Moving the price by one stone shifts the odds only slightly.
- Each fake can be set individually to 'sell as genuine' or 'tell the truth'. If their eye is good enough, they see through it on the spot and the whole deal falls through. The more items in a deal, the more focus haggling costs. Goods that don't sell go back where they came from.

### Cultivation and violence (`js/dao.js`)

- Taking pills, souls, Yao Cores, Essence Blood or Jade Nectar raises cultivation. Once it's full, you need a **key** to break through: Qi Refining → Foundation Establishment takes a Foundation Pill, Foundation Establishment → Golden Core a Blood Infant Pill, and Golden Core → Nascent Soul a Soul Crystal. The key has to be genuine. Fakes and passed-off goods can be swallowed (a fake only has the potency of whatever is wrapped inside, so a fake Foundation Pill turns out to be a Qi Restoring Pill), but they won't break through. If you spot the flaw you can't attempt it, and if you don't, the key is wasted. Breakthroughs are steadier in seclusion at night, and a night of seclusion also raises cultivation. Devouring souls and drinking blood costs virtue.
- The higher your realm, the more clout you have, the more you recover at night, and the harder your lies are to catch.
- **Killing for treasure**: if your cultivation is higher than theirs, you can 'shut the door and beat the dog' at the counter or ambush them at night. Their stones, the goods they brought (which become stolen goods), corpse, soul, Essence Blood and Yao Core are yours. A mortal leaves only a Nameless Corpse and a Wandering Wisp. A cultivator leaves **Cultivator's Remains**, a **Living Soul** and Essence Blood. A yao can be cut open for a Yao Core. If you fail, they take revenge. If someone sees, the Enforcement Hall comes for you. If the victim was an Immortal Sect mole, the Hall treats it as you ridding the sect of a pest. Officials and stewards can't be touched.
- **Soul brand**: with a Soul Pearl as the medium, you burn a mark into the sea of consciousness of someone whose cultivation is below yours.

### Ways to make people obey

Besides spirit stones, the People page lists everything that can bind a person to you, each with its odds and its cost:

| Method | How you get it | Cost |
| --- | --- | --- |
| Gu (Gu Breeder) | Mix gu into food. Whoever eats it becomes gu-bound (if the buyer gives it to someone else, the person who eats it is bound) | If they disobey, the gu gnaws at their heart: a grave wound, but not a fatal one |
| Soul Brand | Outrank their cultivation and plant it with a Soul Pearl | Now and then it slips, and they remember everything |
| Addiction | Lethe Powder addiction at level 2 or above | You feed them a dose every time you give them an order |
| Cultivation Pressure | Be at a higher realm than them | Costs focus and hurts affinity. If it fails, they hold a grudge |
| Self-Interest | Good rapport, or they owe you a favour | Give them a cut every time. They hand over only 50% as tribute |
| Blackmail | You know their secret identity | Hurts affinity. Push them too far and they bite back |

You can order them to pay tribute, plant an informant in the Enforcement Hall, or **gather intel** for you. Only officials bound by gu or a soul brand will do you that one 'favour'.

### Cliques and exclusive deals (`js/politics.js`, the Cliques page 「派系」)

The Enforcement Hall, the War Hall, the Pill Hall and the Young Sect Master's Clique scheme against each other, and every pair of them are enemies. Gifts of stones and offerings of suitable goods (fakes have to get past their eyes) build affinity, and at affinity 30 you can **pledge** yourself to one. What you get isn't goods but deals nobody else can get, a batch each week, bigger and better the closer you are:

- Enforcement Hall: **confiscation auctions** (whole lots of seized goods at 30–40% of value, with clean provenance), **laundering stolen goods** (erases brands and traces), and buying up seized Immortal Sect contraband.
- War Hall: **arms orders** (60% or more above market; members can take orders for Corpse Kings) and **prisoner-of-war sales** (for Cultivator's Remains, Living Souls and Essence Blood).
- Pill Hall: **pill offtake** and **rare material rations** (Yao Cores, Elixir Catalysts and Recipe: Foundation Pill at half price).
- Young Sect Master's Clique: **salon invitations** (nobles show up in droves) and insider market tips.

Each clique's power rises and falls week by week as they denounce one another, and a clique that drops below 20 gets **purged**. If the clique you pledged to falls, the Enforcement Hall raids you and takes your most valuable goods. If its rival falls, you share the spoils. Passing clique **dirt** to a rival speeds that clique's downfall.

### Nobles

Inner-sect young masters, elders' relatives and young ladies of noble families come by. Their budgets are three or four times an ordinary customer's. They only want respectable curios, artifacts and spirit wine and turn their noses up at cheap goods, but their eye is mediocre. **Flatter** them: the higher you lay it on, the more they'll spend and the less closely they'll look. Overdo it and they get suspicious. If you cheat them, most are too afraid of losing face to make a fuss, but the ones who won't swallow it retaliate especially hard.

### Information is merchandise too

**Intel** (密报) is an item. You can use it yourself, sell it or give it away, and it's worthless once it goes stale:

- **Market intel**: a category is about to spike in a few days. Stock up before word gets out, and on the day the rumour comes true.
- **Blackmail**: once you know someone's secret identity, you can record it as intel on the People page. Sell it to the opposing side and they'll deal with him. Sell it back to him and he'll pay triple to keep you quiet.
- **Treasure map**: scavenge at the place it marks, and your first search there is guaranteed to turn up something good.
- **Clique dirt**: hand it to a rival clique to shake this clique's foundations.
- There's an information dealer at the Peddler's. Your eyes and ears, people under your control and people repaying a kindness will also bring you intel.

### The weak, good and evil (`js/karma.js`)

- Desperate, weak people kneel at your counter and beg for help. You can **help** them (they become your eyes and ears and sometimes bring news at night). You can **lend** to them: three times what they need, with one and a half times the loan due in seven days, and if they can't pay you sell them to the mines, take them on as labour, let the interest roll over or write it off. You can **take them on as labour**: they stoke furnaces and haul goods at night, covering the stamina your equipment would cost, and if they're worked to death they leave a corpse and a Vengeful Soul. Or you can throw them out.
- **Virtue** rises when you tell the truth, deal fairly, help people and let people go, and falls when you cheat, devour souls or kill. Virtue brings steady returns. **Word of mouth** makes customers willing to pay more (capped at virtue 70). A good name brings one extra customer a day, and after you've truly helped five people they send you a regular. The cost is that more people come begging, sellers dare to ask more, and if your virtue is high with no cultivation behind it, everyone takes you for a pushover (your clout drops; nobody dares bully you after Golden Core).
- **Good deeds repaid**: the people you've helped remember you. Mostly they just bring you a small gift, some news or a few hundred stones. Now and then someone who's made good comes back to repay you: a quarter off the shop deed, a protective talisman that saves your life (it cancels one arrest, eviction or violent death), a breakthrough item, or a great treasure. This only happens if you're strong enough yourself (Foundation Establishment, or clout 45 and up). If you're known for virtue and have no infamy, the odds of a windfall like this keep rising as the days go on.
- **Karma** (`js/fate.js`): wrongdoing is a gamble. Every betrayal, act of fencing or harbouring, swindle or harm runs up a karmic debt, and a few days later it's a coin flip. Either nothing happens or retribution comes knocking: the victim, their kin or their people come to collect. The principal owed grows with your accumulated sins, so it gets bigger the further you go. If you can't pay, you blow up: your goods are seized, you're beaten to within an inch of your life, and Enforcement Hall attention soars. Get exposed often enough and you gain infamy. Customers lowball you, fewer of them come, people stop bringing you jobs or asking for help, and good deeds stop being repaid. (A healer refuses to treat you only if you've wronged them personally; infamy doesn't spread to them.) Lie low for a while or do plenty of good, and old sins fade. This is a demon sect, and the world is lenient towards evil at first (`fateTolerance()`: before day 30 it takes three units of sin to make one unit of karmic debt, tightening to two by day 90, and the infamy threshold tightens along with it). The base stake of each sin also rises faster as the days go on. At first nobody cares about petty wrongs, but the bigger the shop grows, the more people have their eye on you. No heaven seeks justice for anyone; the only ones who come to collect are victims, kin and the Enforcement Hall. Goods on the market (especially at the Ghost Market) include laced goods and fakes from other people, and only inspection reveals them. If you end up with some, you can take the loss and sell cheap, pass them on to cheat someone else (it only counts as your sin if you knew), or take them apart to learn that particular technique or forgery method, which makes your own work cleaner. Sinful choices in stories carry a `sin: [种类, 分量]` (kind, weight) tag, `resolveChoice` books them all, and the tooltip spells out the stake automatically. Reporting, blackmail, killing, lacing, knowingly selling fakes, lying in appraisals and the like call `commitSin` in their own functions. Design intent: pure good is steady but slow, pure evil blows up sooner or later, and the best play is a balance somewhere in between.

### Top of the production chain

| Product | Recipe | Equipment and requirements |
| --- | --- | --- |
| Soul Crystal | Living Soul + Soul Pearl | Soul Furnace |
| Corpse King | Cultivator's Remains + Soul Crystal, coffin sealed | Corpse Coffin |
| Blood Infant Pill | Yao Core + two Essence Blood + Blood Lingzhi | Alchemy Furnace, Alchemy Lv 2 |
| Soul-Eater Demon Blade | Divine Weapon Blank + Soul Crystal | Forging Bench (Forging Jade Slip), Artifact Forging Lv 2 |

Living Souls, Essence Blood and Cultivator's Remains can only come from killing, prisoners of war or your eyes and ears. Corpse Kings and demon blades also count as the shop's prized pieces and boost your clout.

## The times and the market

- **Calendar**: seven days to a week, twelve weeks to a season, four seasons to a year (336 days). Each day of the week has its own quirk: on Payday demonic cultivators have money to spend, Market Day brings more mortals, Roll Call Day brings more inspections, and on Ghost Market Night rare goods sell well. The seasons change how well spirit herbs and yao plants grow, how fast corpses rot, and the prices of each category. The year has three big festivals: the Mountain-Opening Rite, the Blood Moon Rite (souls and corpses double in value) and the Grand Sect Tournament (artifacts and pills get snapped up). At year's end the annual tribute (岁供) is also due.
- **World line**: four relationships (Immortal–Demon, Demon–Yao, Immortal–Yao, Mortal–Demon) grow steadily more tense, and the state of the world moves from Standoff through Skirmishes, Open War and Great War to Cataclysm. With each step customers are shorter of money, the Peddler charges more and inspections come more often, and after Open War there's a weekly war levy. Peacetime curios and spirit wine keep losing value, while war supplies soar: pills, artifacts, talismans, souls, Iron Corpses, puppets, yao plants and the like (three times or more in a Cataclysm). Selling war supplies to the Demon Sect and the Immortal Sect also fans the flames. Random events happen: caravans ambushed, wounded soldiers returning to the mountain, conscription envoys at the door, Mortal riots, spirit veins severed…
- The State of Affairs page (「时局」) shows the state of the world, relations between the four sides, the calendar, events and market prices by category. Hovering over an item shows how its price is made up.

## Demonic trades

- New goods: Wandering Wisp, Vengeful Soul, Soul Pearl, Nameless Corpse, Iron Corpse, Corpse Poison, Mechanical Puppet, Puppet Schematic, Trance Blossom (seed), Lethe Powder, Bloodvine (seed), Bloodvine Fruit.
- New equipment: the **Soul Furnace** (three Wandering Wisps or one Vengeful Soul make a Soul Pearl; a Soul-Snaring Bell boosts the furnace), the **Corpse Coffin** (a corpse plus a Soul Pearl, sealed for two nights, becomes an Iron Corpse and drips Corpse Poison), the **Puppet Bench** (Dark Iron + Soul Pearl make a Mechanical Puppet), and the **Yao Plant Pot** (Trance Blossom; Bloodvine has to be fed Rotten Bones or corpses). The Alchemy Furnace can turn Trance Blossom into Lethe Powder. Corpses rot into Rotten Bones at a rate that depends on the season.
- A new start, Corpse Driver (赶尸匠, later renamed Corpse Refiner, 炼尸匠). Once war breaks out, you can scavenge the Immortal–Demon Ancient Battlefield (仙魔古战场).

## Hearts and schemes

Everyone acts in their own interest:
- **Whether they come, what they do and what they'll pay** depend on their situation and memories: affinity, wants (everyone has things they want, and if one is in your display case, word gets around), addiction, how tight money is, desperation, worries about the shop's reputation, the season and the war. Desperate people sell their belongings cheap, addicts pay whatever it takes, and people who see something they've been longing for will pay 60% more.
- **Lacing**: mix Lethe Powder (addiction), Heart-Eater Gu (control), Blood Lingzhi (genuinely nourishing) or Corpse Poison (deadly) into Qi Restoring Pills, Spirit Wine, Spirit Spring Water and other goods. It looks no different, and you can sell it or give it away as usual. The shrewder the target and the less they trust you, the likelier they are to catch it.
- **Control**: enthralled people can be ordered to pay tribute or spy on the Enforcement Hall. The landlord, stewards, inspectors, thugs and others also have 'favours' of their own. Every order risks discovery.
- **Gifts**: on the People page you can give anyone goods or spirit stones, and they appreciate the gift according to what they value.
- **Rules have a price**: Enforcement Hall inspectors, conscription envoys, levy collectors and stewards all go by the rules, but each has their own greed and integrity. Bribes come in three tiers, each with its odds shown. Pay enough and the rules soften. Pay too little and they feel insulted, and Enforcement Hall attention rises. Honest officials cost more, and the ones used to taking get easier to deal with over time.
- **Fallout**: when a fake pill hurts someone, lacing is caught, an addict or a poisoned person dies, or a gu is forced out, the victim comes to your door. You can pay up, bribe the Enforcement Hall to hush it up, deny everything, or send Scabby Liu (刘癞子) to 'talk them round', and each has its cost.

### Conditions and checks

Conditions on a person change how events play out (`js/condition.js`):

| Condition | Comes from | Effect |
| --- | --- | --- |
| Injured (Light Wound / Grave Wound / Dying) | Scavenging dangers, fighting for your life, a crushing tournament defeat, being ambushed at the mouth of an alley | Worse in fights, less recovery at night, riskier searches, harder breakthroughs. One level heals every three days, and Bloodvine Fruit or a Blood Fiend Pill cures it at once. While Dying there's a 5% chance each night of dying of wounds (for you and characters alike), and any further injury while Dying kills on the spot. Risky options spell out the consequences when you're at Grave Wound or Dying |
| Poisoned (Mild Poison / Poison Spreading / Poison in the Heart) | Corpse miasma at the Mass Graves, Yao revenge, being drugged | Drains stamina and focus every night (constitution for characters). Mild Poison wears off in four days, while Poison Spreading and worse get worse. Blood Lingzhi or a Qi Restoring Pill cures it. With Poison in the Heart you have a 5% chance each night of dying of poison, and being poisoned again kills on the spot. Characters at Poison Spreading or worse go looking for a doctor themselves and die of poison if they can't find one |
| Qi Deviation | A failed breakthrough | Cultivation won't rise, no breakthroughs, lies slip out easily. One level heals every five days, faster in seclusion, and rootless spirit water (无根灵水) suppresses it |
| Exhausted, Frail, Addiction, Enthralled | Stamina or focus at rock bottom; for characters, a weak constitution, addiction, being controlled | Worse in fights. Frail goes away as constitution recovers. Addiction drops one level every five days once the drug has been cut off for ten days |

Genuine medicine sold or given to a character (not a fake, and not laced with anything harmful) heals their matching wound or poison on the spot. Injured or poisoned customers usually come in to buy exactly that.

**Seeking treatment**: tap the wound or poison in the top bar to list the matching medicine you have (take it directly) and the healers you know. Once you've met someone with medical skill, you can also **consult** them directly on the People page. Ivy Liu and Clara Shen treat wounds and poison, and Needle Xu (a medic cultivator) can also straighten out Qi Deviation. The fee depends on how bad it is and gets cheaper with better rapport (at Close they only charge for the medicine). Greedy healers ask more, and those hostile to you refuse. If you don't know a single healer, you only have the medicine on hand. Cards on the People page mark who's injured and who has medical skill. Open an injured person, and if you have the right medicine you can use 「替他治伤」 (treat their wounds, which really means giving them the medicine). To give a new character medical skill, write `healer: { heals: [...], fee }` in their definition.

If you die, that's an ending. 「伤重不治」 (Died of Wounds) and 「毒发身亡」 (Died of Poison) each have their own ending image (`assets/scene/end_death*`, seen from behind your own counter, with white mourning lanterns hung at the door). If you hold a protective talisman, you're pulled back to Grave Wound or Poison Spreading. The ending image for buying the deed is `end_deed`: the deed in hand, the shelves bare. Ending images are defined in `ENDINGS` in `tools/art/specs.py` and are edits made with `shop_front` as the reference.

The duel `judge` subtracts the two sides' realms, weapons and bodyguards, skill and conditions, adds a bit of luck, and returns a decisive win / win / narrow win / loss / crushing defeat. `trial` rolls against a fixed difficulty.
`fightRoll`, lying, hiding people, killing, scavenging, breakthroughs, and characters' clout and fate all read conditions. Injured or poisoned people mostly miss their big chance, and even the genuine pills you sell them won't get them through a breakthrough. The top bar and the People page show conditions.

The extended cast (55 characters, `js/cast-ecology.js`) debuts gradually between day 6 and day 38, with at most five stories running at once. In simulation you've met about 26 of them by day 40, about 42 by day 60, and all of them by day 90. The shared story templates also read conditions. Someone may turn up injured or poisoned and need treating first. At night you can drive off whoever is leaning on you (success depends on your cultivation and your wounds). If your mind is unsettled when you testify, you give yourself away.

**Tournaments** (`js/tourney.js`): an Outer Disciple Contest every 28 days and a Grand Sect Tournament at year's end. A War Hall deacon comes by four days ahead and tells you who's fighting and what wounds and poisons they carry. You can sign up, bet, drug an opponent or stay away.
On tournament night the bouts are fought round by round. In simulation a healthy Qi Refining fighter takes first place about 10% of the time. One with a grave wound won none of 300 tournaments, was carried off 90% of the time and never got a single prize. A healthy Foundation Establishment fighter wins every time. A drugged opponent's chance of winning drops from about a quarter to zero.

### The cast book: adding and changing characters

Each new named character goes in `js/cast/<id>.js`, and one file is one complete person. It holds their identity, sex, portrait, temperament, storylines (daytime visits, night visits, branches and endings), when they debut, whether they drop in as a regular to trade between story beats, their regular's lines, the 'favours' they'll do once controlled, and their ties to other systems (hooks fired on gifts, trades, each night and death). The engine is `js/cast.js`.

```bash
node tools/cast/cast.mjs faces                 # existing faces: sex, whether every mood is drawn, who uses them
node tools/cast/cast.mjs new <id> --name <name> --faction ren --sex f --title <title> --reuse <face>   # or --art "English image description" to draw a new face
node tools/cast/cast.mjs art <id>              # new faces: GPT-image draws the base and six moods; --redo wasted redraws just one
node tools/cast/cast.mjs check [id]            # walks every choice for broken links, dead nodes and errors, then simulates play to see the character appear and finish
```

For the full syntax and available functions, see the skill `.claude/skills/dangpu-character` (Codex can use it too: `~/.codex/skills/dangpu-character` points to it). Examples:

| Character | Portrait | Story |
| --- | --- | --- |
| Ivy Liu · Wandering Snake Healer | reuses `yao_snake` | Buys medicine at cost to save servants → a Pill Hall deacon comes demanding her → betray her, cover for her or play dumb → she needs a medicinal catalyst during the corpse plague → she repays you (only if you're strong enough do you learn she's the young mistress of the Green Snakes). Five endings |
| Half-Immortal Lu · Fortune Teller | newly drawn | His readings give you market intel → he leaves a lacquer box with you late at night → an Enforcement Hall spy comes calling → open the box: Elder Leng's secret ledger and a confiscation list with your shop's name on it → pass it to a rival, blackmail, reseal it as it was, or hand it over. Six endings |

### The goods book: adding and changing items, recipes and equipment

New goods go in `js/goods/<文件>.js`. `defineItem` defines an item (category, size, price, war supply / luxury / contraband, where it comes from and where it goes), `defineRecipe` adds recipes to new or existing equipment, and `defineMachine` adds new equipment. The engine is `js/goods.js`.

```bash
node tools/goods/goods.mjs browse [category]   # existing items: price, size, where they come from and go
node tools/goods/goods.mjs new <id> --name <name> --cat dan --base 260 --art "English image description"   # or --reuse an existing icon; new-machine adds equipment
node tools/goods/goods.mjs art <id>            # items: base + three quality tiers; equipment: idle + running
node tools/goods/goods.mjs check [id]          # art complete? sources and uses? recipes craftable? profitable? seen in real play?
```

For how to write them, see the skill `.claude/skills/dangpu-item` (Codex: `~/.codex/skills/dangpu-item`). Examples:

| Item | How it's made | Where it goes |
| --- | --- | --- |
| Ageless Beauty Pill (Alchemy Furnace) | Spirit Fruit ×2 + Blood Lingzhi → Ageless Beauty Pill, Alchemy Lv 1 | Peacetime luxury. Female cultivators and fox yao long for it, the Young Sect Master's Clique orders it, and the Rogue Cultivators' League buys it |
| Silkworm Rack (new equipment) | Spirit Silkworm Eggs + Spirit Fruit ×2 → Spirit Silk ×2; Spirit Silk ×6 → Cloud Brocade Robe, Horticulture Lv 1 | The Rogue Cultivators' League buys Spirit Silk. The Cloud Brocade Robe is a 2×2 luxury curio for nobles and Young Sect Master's Clique orders |

## Forgery and appraisal

- **Most goods on the market are passed off**: the surface quality has been pushed up with aging and dye, and the real quality is a notch lower. Fakes (Jade Pendant, Bronze Mirror, Foundation Pill) aren't what they claim to be at all. Every forgery has a workmanship grade (Crude / Ordinary / Fine / Seamless).
- **The demon-revealing mirror**: only the item under appraisal sits on the appraisal bench. Press and drag the mirror by its handle (the lens sits above and to the left of your finger so it isn't covered, and when you let go the mirror stays where it is). The mirror works like a UV lamp. Everything in it is pressed into a dim violet, and the traces of forgery (the wax core under the gold leaf, the swirl marks in the grooves, the new bronze under the rust, the tin solder at the knob base) show their true form and fluoresce, blinking on and off. A genuine piece is one even colour, with nothing glowing anywhere. Every flaw within reach of your appraisal skill shows up clearly. The images are generated by `tools/art/appraise.py`: a realistic base image plus, for each technique, one locally edited patch showing what the mirror reveals. The fluorescence images come from `tools/art/appraise_uv.py`, which compares each patch against the base image.
- **Appraisal skill** depends on the instrument on the appraisal bench: Copper-Framed Revealing Mirror, Chalcedony Revealing Mirror, Bone-Seeing Mirror, Heaven's Eye Pearl, for levels 1 to 4. Flaws whose workmanship is above your appraisal skill don't glow in the mirror. Putting in a better instrument re-examines the storeroom, and things you judged genuine before may be exposed.
- **Buying**: inspect first. If you spot that goods are passed off, you can call it out and beat down the price. Even if you can't spot anything, you can Nitpick to bluff. Pointing out people's flaws offends them, and someone who knows full well and thinks they're powerful will turn on you.
- **Crafts and manuals**: there are nine crafts: Artifact Forging, Alchemy, Soul Refining, Corpse Refining, Puppetry, Horticulture, Brewing, Purification and Forgery. You study manuals level by level to raise quality, yield or speed. Each craft has four levels. Levels 1 and 2 are sold by the Peddler. Levels 3 and 4 aren't. You exchange merit for them, or wait for a lucky break: get close to a master of the trade and wait for them to come and teach you (`TEACHERS`), find one while scavenging (`scrolls` in `LOCATIONS`), or have a good deed repaid.
- **Gu Mastery and planting gu** (Gu Breeder only): raising gu builds experience and levels up automatically, and it can't be learned anywhere else. Gu can only be planted through lacing. Mix the gu into food and sell it or give it away, and whoever actually eats it becomes gu-bound. If it's passed on to someone else, that person is the one bound. People who don't know gu can't mix it in, and eating it yourself does nothing. The gu-bound obey your orders. If they refuse, the gu gnaws them into a grave wound (not fatal). If they fight you, they drop a realm, and in their dealings with you they mostly don't make trouble. At level 3 you can feed Trance Blossom to a golden silkworm gu to refine a Love Gu. It binds one adult woman for life: her affinity is locked at maximum, she goes along with everything, and if she dies, you die. Planting gu on Enforcement Hall people may be noticed and triggers a hidden storyline (`js/gu.js`).
- **Forgery**: the Forgery Bench passes off the goods in its input slots. Put a sample in the module slot, and it can make fakes using the forgery methods you know. Forgery methods come from manuals, or from taking apart fakes you've caught. The higher your appraisal skill, the finer the technique you learn.
- **Selling fakes**: you can sell a fake as genuine (if the buyer's eye is good enough they see through it on the spot, and they may catch on later), or tell the truth and sell it at a seconds price (some people buy fakes on purpose to pass on to others; when they profit they think well of you, and when it goes wrong they blame you anyway).
- **High-grade fakes for gifts**: Immortal Sect disciples have seen it all, and ordinary fakes don't fool them. But sometimes they buy things to give away, not to use, and then they'll knowingly buy a high-grade fake cheap if its workmanship is Ordinary or better.
- **Reading the wind**: whether someone who got burned swallows it, comes to demand redress or takes revenge depends on their grievance, your rapport, and the clout on each side. Clout comes from Demon Sect connections, wealth, backers (Scabby Liu, Bloody-Hand Chen Xiao (血手陈枭), officials you control, acquaintances in the inner sect) and the shop's prized pieces, and close Enforcement Hall scrutiny weakens it. When they demand redress you can pay, bargain, pull rank or deny everything. Revenge varies by person: reporting you to the authorities, ruining your name, smashing up the shop, stealing from you.

## Display and oversight

- **Display case**: goods on display are likely to attract buyers who want exactly that, and they come with more patience and readier money. Goods not on display only sell if a customer happens to ask for something you happen to have. If the display has been taken down by the time a customer walks in, they won't mention 'that … in your case'.
- **Contraband** (Immortal Sect contraband, Demon Sect banned drugs) shouldn't be displayed openly. Passing stewards will see it, and customers with poor rapport will report you. Officials decide, based on rapport, past bribes, greed and integrity, whether to **look the other way, shake you down or report you to the Enforcement Hall**. Honest officials only let it slide if your rapport is very deep.
- **Inspection tip-offs**: inspections are scheduled the night before. A friendly inspector, A-Mu (阿木) in the inner sect, Scabby Liu if you're sworn brothers, a steward used to your bribes, or a Close regular may tip you off in advance. You can also control someone and have them plant an informant in the Enforcement Hall for you. When you get word, take contraband off display and hide it in the hidden compartment before you open.

## Nine playstyles

Every action costs **stamina** and **focus** (the two bars in the top bar), which come back when you rest in meditation. Qi Restoring Pills, Blood Fiend Pills, Bloodvine Fruit, Spirit Wine, Calming Incense, Jade Nectar and the like can be taken to restore them, and building a Quiet Room in the back yard restores more. Equipment at night also needs your energy before it will run.

| Playstyle | Start | Core loop | Main cost |
| --- | --- | --- | --- |
| Salvage and reforge | Scavenger | At night, search the **Sect Ruins** or **Ancient Battlefield** for Broken Artifacts and Failed Pills → the Forging Bench (with the 器鼎 cauldron) and Dark Iron reforge them into treasures (sometimes a Soul-Eater Banner or Dark Iron Essence), and the Alchemy Furnace re-refines Failed Pills (guaranteed with an Elixir Catalyst) | Stamina |
| Forged treasures | Fence | Buy stolen and passed-off goods cheap → put a better mirror on the appraisal bench to see the original owner's **spirit-sense brand** → study brand-erasure manuals to **erase the brand** (an unerased brand lets the owner track it back to you) → apply an **Orthodox Seal Talisman** and sell it at a high price as a genuine piece from a respectable sect | Focus |
| Spring water | Spring Water Seller | The Spirit Spring produces Murky Spirit Water → the Purification Pool washes it with Filter Sand up to rootless spirit water (99%), or with Pure Spirit Sand from Gold-Eater Beetles up to **Jade Nectar** (99.9%) → bottle it in a **Jade Vial** and sell it to cultivators at a high price | A little |
| Beast raising | Beast Tamer | The Beast Pen is divided into **pens** (one row each: four feed slots → four spirit pet slots, one species per pen, with the arrow lit and flowing when the feed matches; build more pens to raise more, up to four). Raise **Treasure Rats** (they bring things back at night, eat Failed Pills and spit out Elixir Catalysts, and grow twice as fast on Beast Feed) and **Gold-Eater Beetles** (they eat Dark Iron Ore or cracked copper bowls to produce Pure Spirit Sand, and Rotten Bones to produce Beast Feed). They breed on their own, and beast-taming manuals make them eat more and produce more | Stamina |
| Heavy forging | Artificer | Pay big for an **Earthfire Furnace** and a **Spirit Stone Mine Contract** (ore delivered daily, extra power) → boil Dark Iron Ore down into Dark Iron Essence → on nights in **seclusion**, four Dark Iron Essence become a heaven-grade **Divine Weapon Blank**. A **Fire-Gathering Array Talisman** doubles that night's output | Materials, lots of stamina |
| Pills | Pill Hall Acolyte | Grow spirit herbs in the Herb Bed → the Alchemy Furnace makes Qi Restoring Pills, Blood Fiend Pills and Foundation Pills. The Pill Fire Array Disk and Elixir Catalysts raise quality. Huge profits in wartime | Materials, focus |
| Talismans | Talisman Scribe | The **Talisman Desk**: Talisman Paper + Cinnabar draws Vajra Talismans, and adding a Wandering Wisp draws Soul-Snaring Talismans. At Talismans Lv 2 you can draw Fire-Gathering Array Talismans, and at Lv 3 you use Taiqing Talismans to draw Orthodox Seal Talismans | Few materials, lots of focus |
| Ghost Market trader | Fence | At night, go to the **Demonic Ghost Market**, the **Rogue Cultivators' League** or the **Sect Wholesaler** to buy and sell in bulk. Wholesale prices don't chase the market up, so hoarding to resell in wartime brings the fattest margins. **Smooth Talk** lets you push prices down or up, but if it fails the other side gets wary | Focus |
| Spymaster | Any | Customers each have a secret identity (Immortal Sect mole, Yao spy, yao hunter, deserter…). See through them with **Spirit Sense Probe** and report them to the opposing side for **bounty, merit and reputation** (at the counter you secretly pass a message and the trade goes ahead as usual; they're taken away after they leave and the bounty arrives later). Or blackmail them, or keep their secret and bank the favour. Friendly regulars will tell you about other people. **Merit** can be exchanged at each side's informants for local specialties at very little cost | Focus |

Each playstyle has been verified with a simulated player that runs only that strategy (see below). Once trading moved to the trade tray, a single customer could buy and sell several things at once and cash flowed faster, so the coefficients were turned down to match. Goods bought on the side fetch only 65%, each additional unit of the same goods is worth less than the last, more items make haggling cost more focus, and the focus cost of each haggle was doubled. In simulation, cash on hand at day 60 for all nine playstyles is roughly what it was before the change. Some additional simulated players show that a shop that only does good mostly doesn't survive 50 days. Murder and robbery bring in nearly 80% more, but often end in arrest. A blacksmith pledged to the War Hall makes about 9,000 extra spirit stones in 60 days from arms orders alone. A single deal with a noble often comes to 600 or 700 stones, and 80% of the fakes sold to nobles go unnoticed.

## People and stories

Everyone in the servants' quarter has a name and a memory. The People page shows your dealings with each person, their affinity and their fate.

- **Sex**: the sex of every face is recorded (`FACE_SEX` in `js/people.js`). A passer-by gets a face first, then a name and a title to match (inner-sect senior sister/brother, masked female cultivator/cultivator, servant boy/girl, inner-sect young master / young lady of a noble family). Self-references in dialogue (老子/老娘, 本少爷/本小姐, 本姑娘/本大爷) and 'he/she' (他/她) in memories and rumours change accordingly.
- **Memory and affinity**: lowballing, fleecing, selling fakes, getting caught lying, telling the truth, giving a discount, helping in a pinch… it's all remembered. Affinity affects patience, offers and opening lines. Once hostility runs deep enough, they refuse to deal with you. Close regulars sometimes bring gifts or warnings from the Enforcement Hall.
- **Voice**: Mortals are humble and streetwise (“掌柜的”, “俺”), the Demon Sect overbearing (“老子”, “开铺的”), the Immortal Sect polite and distant (“在下”, “店家”), and the Yao wild and blunt (“吾”, “人族小掌柜”). The same person goes from cold to confiding as affinity grows, and regulars bring up things you did long ago.
- **Fate**: regulars have lives of their own. They reach Foundation Establishment, get promoted to the inner sect, strike it rich, get robbed, die in the war, suffer Qi Deviation, or leave the servants' quarter. Genuine pills you sell may help someone break through (and they owe you one). Fake pills may cause Qi Deviation (and their kin come demanding redress). When someone close to you dies, their family brings you a keepsake.
- **Storylines** (`js/stories.js`): each storyline is a state machine that advances day by day. Choices change characters' fates, the shop's situation and the story to come, and the costs are written on the options.

| Character | Identity | Choices and consequences (examples) |
| --- | --- | --- |
| Broken-Bowl Chen (破碗陈) | Beggar | Give alms, use him or drive him off. On the rainy night he's being hunted, hide him, hand him over or bar the door. Hide him and he later repays you as the former Demon Sect elder Bloody-Hand Chen Xiao (「血手陈枭」). Betray him and you get reward silver, and he dies in the Blood Prison |
| Truant Hu (胡不归) | Swindler | Sells you a fake ancient mirror (you can see through it with the demon-revealing mirror, expose him, or play along) and pulls you into investing in a treasure map. He may run off with the money, or be caught by you and Scabby Liu and put to work for you. When he's in trouble, vouch for him or distance yourself, and he gives up his accomplices |
| Scabby Liu (刘癞子) | Thug | Pay protection money (give in), buy him drinks, show steel, report him or refuse to pay (stand up to him). Refuse and the shop gets smashed; report him and he takes revenge once he's out of jail. Become sworn brothers and someone keeps watch at night, but the neighbours turn cold. When he goes to war with the Black Dog Gang (黑狗帮), whether you help decides whether he lives |
| Steward Qian / Manager Sun (钱执事 / 孙管事) | Administrators | Fence goods for the landlord in exchange for a rent discount, or refuse and see your rent raised. When the new Manager Sun audits the books, testify truthfully, lie to cover, or keep your head down. Your choice decides whether the landlord is replaced, the rent and deed price, and how strict inspections are. Testifying also brings revenge by arson |
| A-Mu (阿木) | Servant boy | Pawns his late mother's jade pendant to pay for his apprenticeship gift. Pay its true value, pay what he asks, lowball him, lend him money or refuse. If he later finds out you cheated him, he turns on you. He becomes an inner disciple who looks out for you, or joins the Enforcement Hall to investigate you |
| Satin Bai (白绡) | Fox yao | Searching for her kin's Yao Cores: return them, sell them to her at half price, refuse, or set her up. Take her in on a rainy night to win the Yao's protection. Betray her and her sister comes for revenge |
| Cliff Gu / Frost Han (顾青崖 / 寒霜) | Immortal Sect renegade / pursuit envoy | Buy his forbidden sword, pay his travel money or report him. When the pursuer comes, betray him or lie to cover for him. Cover for him successfully and you later get a letter from the Southern Frontier |

## Directory layout

```text
index.html          entry point
css/style.css       UI styles
js/data.js          items, equipment, starts, difficulties, factions, market, scavenging tables
js/art.js           appraisal pieces: forgery methods, flaws under the demon-revealing mirror, images (realistic base + mirror patches)
js/game.js          rules and state: grids, customers, haggling, night settlement, rent, inspections, scavenging
js/people.js        character records, memory and affinity, faction voices, life paths
js/stories.js       storyline engine and each character's story
js/world.js         calendar cycles, four-faction relations and war, world events, market
js/intrigue.js      wants and visit decisions, lacing, addiction, mind control, gifts, bribing officials, blowback
js/forgery.js       skills and manuals, forgery bench, appraisal and inspecting goods, fakes you sold, power and opportunism
js/oversight.js     oversight and reports of banned displays, inspection scheduling and tip-offs
js/vitality.js      stamina and focus, restoring by consuming, seclusion
js/crafts.js        reforging, Earthfire Furnace, Beast Pen, Talisman Desk, bottling, brand erasure and sealing
js/market.js        Ghost Market, Rogue Cultivators' League, Sect Wholesaler, smooth-talk duels, merit exchange
js/intel.js         secret identities, spirit-sense probes, reports, blackmail, clues; intel creation, trade and effects
js/trade.js         trade tray: multi-item deals, net price, item-by-item settlement
js/dao.js           cultivation, breakthroughs, killing for loot, planting soul brands
js/politics.js      sect cliques, exclusive deals, infighting and purges, nobles
js/karma.js         virtue, the desperate asking for help, loans and bonded labor, good karma
js/goods.js         goods registry engine: defineItem / defineRecipe / defineMachine
js/goods/           goods registry: one file per item or production chain
tools/goods/goods.mjs goods tool: browse / list / new / new-machine / art / check
tools/art/smitten.mjs love-gu mood: adds a blushing, lightly dressed portrait for every adult woman's face (--list shows gaps; drawn on a solid screen, keyed by tools/art/chroma_key.py)
tools/goods/grids.mjs equipment grid audit: do inputs fit, can one night's materials be loaded, do outputs fit; --mobile measures equipment windows in headless Firefox on phone and desktop
tools/lib/          shared tool code: headless game loading, image generation and post-processing
tools/guide/        player guide: guide.mjs (build / check / missing; Chinese and English), tables.mjs (tables, name references, coverage lists, probes), en.json (English names), en-terms.md (English terminology)
guide/src/          guide sources ({{ expressions }}, [[kind:id]], no hand-written numbers); en/ holds the English sources; guide/*.md and guide/en/*.md are generated, do not edit
tools/art/appraise.py appraisal images: forgery traces under the mirror (masked local edits), mirror cut-out and measurements
tools/art/appraise_uv.py mirror glow images: patches compared to the base pixel by pixel, forged spots glow
js/condition.js     conditions (Injured, Poisoned, Qi Deviation…) and checks (judge for fights, trial for difficulty)
js/tourney.js       tournaments: Outer Disciple Contest, Grand Sect Tournament
js/cast.js          character registry engine: defineCharacter, appearances, hooks, regulars' lines
js/cast/            character registry: one file per character
tools/cast/cast.mjs character tool: faces / list / new / art / check
js/ui.js            rendering, drag and drop, dialogs and interaction
assets/             realistic art (webp, made with GPT-image) and fallback SVGs (scene / chars / items / machines / ui); art.js lists the webp files. Style guide: assets/STYLE.md
js/look.js          image lookup: realistic art first; faces and moods, item quality and state, where customers stand
tools/art/          art pipeline: specs.py (what to draw), build_manifest.py (batch manifest), postprocess.py (to webp, contact sheets)
tools/render_svg.py renders SVGs to PNG previews or contact sheets for checking art offline
```

Previewing assets: `python3 game/tools/render_svg.py game/assets/items --sheet /tmp/items.png` (requires the Python GI bindings for the system's librsvg, and Pillow).
