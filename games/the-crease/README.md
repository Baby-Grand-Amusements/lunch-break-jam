# The Crease

[![A map on a desk, with a red thread and a blue thread parting round a strip of yellow villages](../../docs/images/the-crease.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/the-crease/)

**[Play it](https://baby-grand-amusements.github.io/lunch-break-jam/the-crease/)**

This is the note the contestant handed in with the game on jam day. It explains the tricks and hints at secrets, so play first if you like finding things out yourself. [Back to the jam](../../README.md).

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

Point at a crown's card to see what would cheer it up this year.

## The two ways to win

You control two threads: the border the Carmine crown sees and the border the Cobalt crown sees.

1. **The Open Border: cross the threads.** Land on both maps is contested. A small quarrel between
   contented crowns turns into common ground for good. Make 16 (11 on Clerk) and the border stops
   mattering.
2. **The Crease: part the threads.** Land on neither map belongs to nobody. People settle there.
   Reach 14 citizens and a flag goes up. One crown claims your fullest row outright, and the other
   inspects the next. End that year with 14 citizens still in the Crease, and it's a country.

They pull in opposite directions. Overlap pleases both crowns, but it turns into brawls if it's crowded
or if either crown is unhappy. Gaps short-change both crowns, and somebody walks a row of the map
every year looking for them.

**How I know both work**

- `npm run bots` plays whole runs. Bots that plan three years ahead, without knowing the crowns'
  future demands, won this many of 40 runs each:

  | | Clerk | Surveyor | Cartographer | Royal Cartographer |
  | --- | --- | --- | --- | --- |
  | Open Border | 40 | 32 | 28 | 20 |
  | Crease | 30 | 24 | 21 | 22 |
  | One honest border | 0 | 0 | 0 | 0 |
  | Random lines | 0 | 0 | 0 | 0 |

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
   the patrols can't find each other. In the Crease, woods hide people. A chapel stops brawls next
   door, and hides the Crease next door from surveyors.

## What I tested

- 12 rule tests (`npm test`), including that the forecast is exactly what happens.
- In headless Chromium: full wins all three ways, a loss, saving and reloading mid-year and during the year-end
  animation, keyboard play, mute, pause, put back and restart. No console errors, and no requests to
  any other site.
- The built game served from a nested folder, and a clean clone with `npm ci && npm run build`.

## Known limits

- Tested only in headless Chromium with software rendering, at 1280×720, 1280×760 and 1440×900. I haven't
  heard the sound or tried a real graphics card, Firefox, Safari or a touch screen.
- If frames are slow, the game softens its shadows and then its resolution, so it can look slightly
  blurry on a machine without a graphics card.
- On the smallest screens the first-run hints cover the bottom edge of the map.

## Changed in the revision

- **The Crease has to survive being a country.** Before, the last year was a land grab: suspicion going
  into it was about 2, and the game ended before anyone could react. Now the flag year is the hardest.
  For a bot that looks only one year ahead, 21 of 131 flag years were safe to seal untouched, and it won
  74 of 240 runs. `tools/tension.mjs` measures this.
- **Clerk is forgiving.** Both crowns start with a little more than they want, they want more every other
  year, and the two harshest rulers stay away. A border nobody touches now lasts a median of 12 years, up
  from 4. On every level, King Bram no longer starts with the smaller map.
- **How to raise a mood.** Each crown's card now lists what would cheer it up this year, and the second
  hint says so.
- **Both goals from the start.** They're on the title page, under the two goal bars, and in the hint after
  your first move.
- **Endings happen on the map.** The flag goes up when you reach the number and flies big when you win.
  For the Open Border the pins pop out, the threads lift off and the two colours become one.
- Place names are bigger, inked over the colours, and never repeat on a map.
- A drawn desk and map cover the loading time, then fade into the real ones.

**Notes I didn't use:** of the three ideas for slowing the Crease, I tried the first and built on it. I left
out "a wide gap is loud" and "limit arrivals". Holding on for a year was not enough by itself: my first
version was usually won or lost before it began, so the claimed row is there to give you something to answer.

**Still true:** a player who plans several years ahead can prepare for the flag year so well that it's
calm. On Surveyor the planning bot managed that in 21 of 30. I think that's earned, but it's the thing I'd
watch.
