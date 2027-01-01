# Frost Fair

[![Striped stalls, an elephant and a bandstand on a frozen river, with dark holes opening in the ice](../../docs/images/frost-fair.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/frost-fair/)

**[Play it](https://baby-grand-amusements.github.io/lunch-break-jam/frost-fair/)**

This is the note the contestant handed in with the game on jam day. It explains the tricks and hints at secrets, so play first if you like finding things out yourself. [Back to the jam](../../README.md).

Build a fair on a frozen river in ten days, on ground that cracks, melts and holds grudges.

**Genre:** city builder and roguelite.

## Engine

Phaser 4.3.0. It runs the scenes, the clock, mouse and keyboard input, tweens, particles, cameras, additive lights, canvas textures and text. The rules sit apart in `src/sim.js`, which is what lets the morning forecast and the test bots play the same game you do. The art is drawn in code and the sound is synthesised in code. Fonts are IM Fell English and Cabin (both OFL, licenses in `public/licenses`).

## Controls

Everything works with the mouse. Every button also has a key, printed on it.

| | |
| --- | --- |
| Pick a stall, then a tile | click, or `1` `2` `3` |
| Tools | `Q` saw, `W` pack ice, `E` raise tower, `A` move, `S` pack up, `D` rope off |
| Sledge, hire, Winter's gift, new offers | `Z` `X` `C` `R` |
| Open the fair, or pause it | `Space` |
| Double speed, sound, cancel or menu | `F`, `M`, `Esc` (right click also cancels) |

Pause, restart (in the menu) and sound off are all there. The game saves every time you do something in the morning, so closing the tab costs at most the day in progress.

**Run length:** a day takes 25 seconds at normal speed, so ten days are a little over 4 minutes of open fair. Planning is untimed. I expect 7 to 10 minutes a run, but that is an estimate: no person has been timed on it.

## Ways to win

1. **Fortune.** Run hot and crowded, and sledge 700 gold ashore before the thaw. Unbanked gold makes the bandstand heavier, and if the bandstand sinks the run is over. Guests pay half as much again on day 8, double on day 9 and triple on day 10, just as the ice is at its worst.
2. **The Winter's Court.** Quarry the river for ice and raise a palace that is still grand enough at dusk on day ten. The goal starts at 16. Once the palace is worth noticing, Old Winter calls on days 5, 7 and 9: each time the goal rises by 4, and you pick one of two demands to live with. The Thaw also takes the top two courses off every tower, or one if it is sheltered, so the bar shows what would be left.

There is a third ending. The title page admits it exists. **Spoiler at the bottom.**

**How I know they work.** `tools/bots.mjs` plays whole runs with no engine. At the first winter, over all three rivers, with the final rules:

| Bot | Runs | Won its own way | When |
| --- | --- | --- | --- |
| Careful, playing for Fortune | 42 | 40 (95%) | 1 on day 7, 18 on day 8, 16 on day 9, 5 on day 10 |
| Careful, playing for Winter | 42 | 17 (40%), plus 1 that sailed | always judged on day 10 |
| Places stalls at random, banks its gold | 120 | 0 | |

The later winters are much harder. At the last one the Fortune bot won 3 of 18 on two rivers, and the Winter bot 1 of 10 on one. A bot also played a run to each of the three wins inside the real game, in a browser.

## Three reactions I'm proud of

- **Ale and anything.** Merry guests pay double at every later stall, and weigh double too. An ale tent near the steps makes the whole street richer and heavier.
- **Saw, hole, hut, oven.** A crack always runs to the weakest ice beside it, and open water swallows it. So a hole you cut for blocks also protects the street, feeds a Fishing Hut, and the hut raises the price at a Gingerbread Oven beside it. The hole also makes every tile round it hold 1 less.
- **Straw and rime.** Straw shelters a tower from warm days. But melting is also what sheds rime, so a sheltered tower keeps its height and gets heavier every night until the ice under it needs packing.

## Changed in the revision

- **Winter's Court no longer settles early.** Old Winter now visits, as above. He might want more grandeur, fewer guests, heavier rime, open water beside the palace, or a course off your two tallest towers.
- **Fortune now runs late.** The goal went from 420 to 700, and guests pay more on each of the last three days. The careful bot used to finish around days 6 to 8. It now finishes on days 8 to 10 in all but 1 of its 40 wins.
- **One narrow escape, on the first winter only.** The first time the bandstand goes through, the band runs for the best ice nearby and half the strongbox sinks. The clock stops so you can see it. A beginner bot that packs stalls round the bandstand sank by day 5 in 21 of 42 runs without the escape, and in none with it. It still nearly always sinks in the end, but its median run went from 6 days to 9. The red cross still shows before you open, because the forecast ignores the escape.
- **The sky, the banks and the river run to the edges of the window**, whatever its shape. Stakes and rope mark where the fair stops.
- **Hints expire**, sold stalls leave an empty crate, and the top row of ice now sits clear of the quay.
- Tower text now says what a tower will be worth after the Thaw, and what would shelter it.

**Notes turned down:** none outright. From the ideas for Old Winter I left out a palace that must stand in a particular place, because by day 5 it can't be moved, and a surprise there would punish building early.

## Tested

- Clean `npm ci` and `npm run build` from a fresh clone, with the build served from a nested subfolder: no outside requests, and a run survives a reload.
- In headless Chromium: all five endings, the escape, Old Winter's visit (including a reload while he waits for an answer), a save from the first version, the pause menu and its restart, mute, and windows from 1000x760 to 1920x900, including a resize in the middle of a run.
- The first four days by hand with real clicks, but that was before the revision.

## Rough edges

- Nobody has listened to the sound. It runs without errors, but I can't hear it from here, so the mix is a guess.
- I haven't played a full ten days by hand. Full runs were played by bots, so the new balance is tuned to them and not to people.
- In 12 of the Winter bot's 17 wins, its palace was already grand enough for the final goal by day 6 or 7. It didn't know that, since he hadn't asked yet, but a strong start can still carry you.
- The first winter may now be too kind to a careful Fortune player.
- Tested only in Chromium, with software rendering. Touch should work but is untested, and there is no hover preview on touch.

<details>
<summary>Spoiler: the third ending</summary>

**The Fair That Sailed.** Saw all the way round the bandstand so its ice touches neither bank, with at least 5 stalls aboard counting the bandstand. When the river breaks, your slab floats off with the fair on it. A Plank Bridge keeps guests coming across the gap, and doesn't tie you to the shore. A simple bot managed it in 20 of 48 runs on two rivers, but only 1 of 24 on the Old Piers, where stone can't be sawn and you may have to move the bandstand first.

</details>
