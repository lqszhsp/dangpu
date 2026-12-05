# Calendar and war

[Back to contents](README.md)

A week is {{ WEEK_LEN }} days, a season {{ SEASON_LEN }} days, a year {{ YEAR_LEN }} days. The market rises and falls with the weekday, the season, festivals and the war; the calendar in the top bar and the daily seasonal bulletin tell you what's selling today.

## Weekdays

{{ T.weekdays() }}

## Seasons

{{ T.seasons() }}

How fast spirit herbs grow in the [[machine:herbbed]], and how fast a [[item:corpse]] rots down to [[item:bones]], both depend on the season.

## Festivals

{{ T.annual() }}

## War

Relations between the four powers — Mortals, the Immortal Sect, the Demon Sect and the Yao — keep getting tighter; each time tension crosses a threshold the war moves to the next stage, and it only ever goes up. {{! WAR_STAGES.every((w, i) => !i || w.at > WAR_STAGES[i - 1].at) }}

{{ T.wars() }}

- In wartime, war goods — pills, artifacts, talismans, souls, corpse puppets, yao plants — are in ever greater demand, while luxuries like curios are worth less and less. {{! (() => WAR_CATS.length > 0 && WAR_STAGES[WAR_STAGES.length - 1].war > WAR_STAGES[0].war)() }}
- The fiercer the war, the more frequent the inspections and the higher the Peddler's prices; later on fewer customers come by, and the sect starts conscripting goods every week.
- Once fighting breaks out, the [[loc:battlefield]] turns up more battlefield relics (see [Scavenging, cultivation and tournaments](adventure.md)).
