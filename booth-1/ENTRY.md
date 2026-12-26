# Frost Fair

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

1. **Fortune.** Run hot and crowded, and sledge 420 gold ashore before the thaw. Unbanked gold makes the bandstand heavier, and if the bandstand sinks the run is over.
2. **The Winter's Court.** Quarry the river for ice, raise a palace worth 42 grandeur, and still have it standing at dusk on day ten. Every hole weakens your ground, rime makes the towers heavier each night, warm days melt them, and Old Winter raises his price for every fire you light.

There is a third ending. The title page admits it exists. **Spoiler at the bottom.**

**How I know they work.** `tools/bots.mjs` plays whole runs with no engine. At the first winter, over all three rivers:

| Bot | Runs | Won its own way |
| --- | --- | --- |
| Careful, playing for Fortune | 42 | 31 (74%) |
| Careful, playing for Winter | 42 | 22 (52%), plus 3 that ended up winning another way |
| Places stalls at random, banks its gold | 120 | 22 (18%) |

At the hardest winter the Fortune bot won 11 of 28 on two rivers, and the Winter bot 3 of 14 on one. A bot also played a run to each of the three wins inside the real game, in a browser.

## Three reactions I'm proud of

- **Ale and anything.** Merry guests pay double at every later stall, and weigh double too. An ale tent near the steps makes the whole street richer and heavier.
- **Saw, hole, hut, oven.** A crack always runs to the weakest ice beside it, and open water swallows it. So a hole you cut for blocks also protects the street, feeds a Fishing Hut, and the hut raises the price at a Gingerbread Oven beside it. The hole also makes every tile round it hold 1 less.
- **Straw and rime.** Straw stops a tower melting. But melting is also what sheds rime, so a sheltered tower keeps its height and gets heavier every night until the ice under it needs packing.

## Tested

- Clean `npm ci` and `npm run build`, with the build served from a nested subfolder: no outside requests, and a run survives a reload.
- All five endings, restart, the menu's way back to the title, favours, and the auto-pause the first time ice groans, in headless Chromium.
- The first four days of a fresh game by hand, with real clicks.

## Rough edges

- Nobody has listened to the sound. It runs without errors, but I can't hear it from here, so the mix is a guess.
- I haven't played a full ten days by hand. Full runs were played by bots.
- Tested only in Chromium, with software rendering. Touch should work but is untested, and there is no hover preview on touch.
- Late in the Winter's Court plan, a lucky run of cold weather can leave little to do on days 7 and 8.

<details>
<summary>Spoiler: the third ending</summary>

**The Fair That Sailed.** Saw all the way round the bandstand so its ice touches neither bank, with at least 5 stalls aboard counting the bandstand. When the river breaks, your slab floats off with the fair on it. A Plank Bridge keeps guests coming across the gap, and doesn't tie you to the shore. A simple bot managed it in 34 of 80 runs on two rivers. It never did on the Old Piers, where stone can't be sawn and you would have to move the bandstand first.

</details>
