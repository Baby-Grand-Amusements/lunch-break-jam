# The Crease

**You draw the border between two rival crowns. You draw it twice, once for each of them, and the maps don't have to agree.**

Strategy and roguelite.

## Engine

Babylon.js 9.40. It runs the render loop, the tabletop scene and its shadows, the instanced toy
models, the threads (tubes rebuilt as you drag), the pins, the ray and projection maths behind
picking, billboards, tweens and particles. The map sheet is a live texture on a 3D mesh. The cards
and buttons are HTML on top. All art, sound and music is made in code. The fonts are IM Fell English
and Alegreya Sans, both SIL OFL 1.1, from Fontsource packages that include their licences.

## Controls

- **Mouse:** drag a pin sideways. Point at any hex to see what it does. Seal the year.
- **Keyboard:** up/down picks a row, left/right moves the thread, Tab swaps thread, Space seals,
  Z puts everything back, P pauses, M mutes, H opens the field notes.
- Pause has restart. Every move is saved, so you can close the tab at any time.

**Run length:** up to 12 years, and most wins come in years 5 to 9. My estimate is 5 to 8 minutes,
at 40 to 50 seconds a year. No person has timed it.

## The two ways to win

You control two threads: the border the Carmine crown sees and the border the Cobalt crown sees.

1. **The Open Border: cross the threads.** Land on both maps is contested. A small quarrel between
   contented crowns turns into common ground for good. Make 14 and the border stops mattering.
2. **The Crease: part the threads.** Land on neither map belongs to nobody. People settle there.
   Reach 20 citizens before the surveyors work it out, and it's a country.

They pull in opposite directions. Overlap pleases both crowns, but it turns into brawls if it's crowded
or if either crown is unhappy. Gaps short-change both crowns, and somebody walks a row of the map
every year looking for them.

**How I know both work**

- `npm run bots` plays whole runs with bots that plan ahead without knowing the crowns' future
  demands. Over 40 maps at the second level, the open-border bot won 24 and the country bot won 24.
  A single honest border won 0, and random lines won 0.
- `tools/playthrough.cjs` plays winning runs of each kind through the real interface, with mouse drags.

There is also a third way to win. It isn't explained in the game, only hinted at in the list of endings.

## Three reactions I'm proud of

1. **Lend the village.** If a surveyor is due in your secret village's row, hand it to a crown for a
   year. Nobody sees it, the houses make that crown happier, and you take it back afterwards, one
   house a hex smaller.
2. **Dinner instead of swords.** Raise houses in the Crease, then put that land on both maps. The
   villagers sit the patrols down to dinner, and the quarrel mends in one year instead of two. One
   way to win feeds the other.
3. **Woods and chapels change sides with you.** Contested woods are a lie that never goes stale, because
   the patrols can't find each other. Uncontested by anyone, woods hide people. A chapel stops brawls next
   door when it's contested and hides villages next door when it isn't.

## What I tested

- 10 rule tests (`npm test`), including that the forecast is exactly what happens.
- In headless Chromium: full wins, a loss, saving and reloading mid-year and during the year-end
  animation, keyboard play, mute, pause, put back and restart. No console errors, and no requests to
  any other site.
- The built game served from a nested folder, and a clean clone with `npm ci && npm run build`.

## Known limits

- Tested only in headless Chromium with software rendering, at 1280×720 and 1440×900. I haven't
  heard the sound or tried a real graphics card, Firefox, Safari or a touch screen.
- If frames are slow, the game softens its shadows and then its resolution, so it can look slightly
  blurry on a machine without a graphics card.
- On the smallest screens the first-run hints cover the bottom edge of the map.
