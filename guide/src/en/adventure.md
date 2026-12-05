# Scavenging, cultivation and tournaments

[Back to contents](README.md)

## Scavenging

After closing up you can go out scavenging, one place per night. Every search costs stamina and focus, and the chance of running into danger climbs with each one; danger ends the outing on the spot, and may leave you injured or poisoned, lighter in the purse, or with the Enforcement Hall's attention. Scavenging while hurt costs more and goes wrong more often (see [Wounds, poison, healers and death](health.md)).

{{ T.locations() }}

What you dig up varies in quality, and anything with appraisal patterns on it (pills, jade pendants, old mirrors) is more often than not a fake — appraise it before you sell it.

## Cultivation

Taking pills and refining souls raises your cultivation; once you've built up enough, take a breakthrough item and try to break through.

{{ T.realms() }}

Things you can take or refine:

{{ T.cultXp() }}

- The ones marked "Hurts virtue" are evil things: each one you take knocks a point off your virtue.
- Odds of breaking through: with just enough cultivation, roughly {{ pct((fresh(), S.cult.xp = REALMS[1].need, breakOdds())) }}; higher in seclusion, and higher the more cultivation you've banked; injury and poison both drag them down. A failed breakthrough costs you cultivation and gives you [[cond:deviation]]. {{! (() => { fresh(); S.cult.xp = REALMS[1].need; const a = breakOdds(); S.retreat = true; const b = breakOdds(); S.retreat = false; addCond('me', 'injured', 1); return b > a && breakOdds() < a; })() }}
- **The breakthrough item has to be genuine and full grade**: fakes and low-grade goods passed off as better ones will go down fine (a fake only carries the potency of whatever it was wrapped around — a fake Foundation pill works like a Qi pill), but they won't get you through. If you've spotted the flaw, you can't attempt with it; if you haven't, it gets used up in the attempt for nothing — no breakthrough, though no lost cultivation either. If you hold a genuine one, use the genuine one first. {{! (() => { fresh(); S.cult.xp = REALMS[1].need; const f = giveItem('pill_found', { fake: true }); const xp = cultXp(f) > 0 && cultXp(f) < cultXp(makeItem('pill_found')); const r0 = Math.random; Math.random = () => 0.001; const r = breakthrough(); Math.random = r0; const failed = !r.ok && S.cult.lv === 1 && S.cult.xp === REALMS[1].need && !condSev('me', 'deviation'); giveItem('pill_found', { fake: true, revealed: true }); const blocked = !!canBreak(); fresh(); S.cult.lv = 2; S.cult.xp = REALMS[2].need; const d = giveItem('blood_infant', { q: 30 }); dressUp(d, 2); Math.random = () => 0.001; const r2 = breakthrough(); Math.random = r0; return xp && failed && blocked && !r2.ok && S.cult.lv === 2; })() }}
- You can only lay hands on someone (shutting the door on them, ambushing them at night) if your realm is above theirs. {{! (() => { fresh(); const p = Object.values(S.people).find(p => killable(p) && npcLevel(p) >= S.cult.lv); return !p || !!canKill(p); })() }}

## Tournaments

There's an Outer Disciple Contest every {{ TOURNEY_EVERY }} days, plus the Grand Sect Tournament at year's end. A War Hall steward drops by a few days ahead to tell you who's fighting and what wounds and poisons they're carrying. You can sign up, place a bet, drug an opponent, or stay home.

{{ T.tourney() }}

- Fighting while injured or poisoned is a hard way to win, and taking another beating with [[cond:injured]] at level three can kill you (see [Wounds, poison, healers and death](health.md)).
- Winning earns you spirit stones and prizes, plus Demon Sect reputation, merit, and rapport with the War Hall.
