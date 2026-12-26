# Slack Water

**Build a town on a tidal flat, where every building works twice: once dry, once drowned.**

City builder with roguelite drafting.

## Engine

Phaser 4.3.0. It runs the scenes, the loop, input, tweens, particles, the scrolling water, depth sorting, baked card textures and the audio context. The rules live apart from it, in `src/sim`, so the on-screen forecast and the real tide run the same code.

## How it plays

Twelve tides, each generally higher than the last. Before each one you place a building from three that washed ashore, and spend wood on walls, digging or extra buildings. Then the sea comes in. Fish ride it inland, pearls ride it back out, and goods always follow the strongest stream. Everything the tide is about to do is drawn on the board before you commit.

## Controls

| | |
| --- | --- |
| Mouse | Pick a card, point at a tile to see what would happen, click to build. Point at any bar, top left, to preview that tide. Right-click cancels |
| `1` `2` `3` | Pick a building |
| `W` `D` | Wall, dig |
| Arrows, `Enter` | Move the pointer, build |
| `Z` `R` | Undo, swap the driftage |
| `Space` | Let the tide in, then hurry it along |
| `Esc` or `P`, `M` | Pause (with restart), sound |

Touch works too: tap once to preview, again to build.

**A run:** about 7 to 9 minutes. That is an estimate. The tides take about a minute and a half in total, and the rest is thinking time. No person has timed it yet. The run is saved after every move.

## Two ways to win, and one more

- **Hold the shore:** 12 townsfolk still housed after the spring tide.
- **Let it in:** 16 seafolk living in drowned homes after it.
- There is a third ending. The title page keeps a space for it.

How I know they work: `tools/bot.mjs` plays whole runs with one plan in mind, over every shore and omen.

| Bot, 30 runs each | Hold the shore | Let it in |
| --- | --- | --- |
| Plans to the last tide, all 12 buildings | won 29 | won 22 |
| Thinks 2 tides ahead, 8 starting buildings | won 7 | won 18 |

So the shore is safer if you plan for it, and the sea forgives more if you don't. I also had the bot play complete runs to all three endings in the real game, in a browser, with real mouse clicks.

## Three reactions I'm proud of

1. **Your best street becomes a rip.** A cottage in the main creek catches every pearl. When a higher tide feeds that creek, it turns into a rip and sweeps your seafolk out. A wall may only send the water round the other side. Kelp calms it, but also silences a bell or a mill next to it.
2. **Fish or pearls.** Both plans live off the same few fish. A drowned oyster bed eats one to make a second pearl, so whoever sits first on the stream decides who the town is for.
3. *(Spoiler)* **The chapel.** Dry, it shelters townsfolk who are flooded out. Drowned, it turns the ones next door into seafolk. Fill a cottage with fish, then drown it on purpose.

## What I tested

- `node --test tools/test.mjs`: 17 tests, covering both jobs of all 12 buildings, the spring tide, moving house, the endings, and 400 random runs in which the forecast always matched the tide.
- In headless Chromium, served from a subfolder: full runs, keyboard play, undo, pausing mid-tide, reloading and resuming, touch, and a double-density screen. No page errors and no outside requests.

## Rough edges

- I have not heard the sound. It is synthesised, and the machine I built it on has no speakers.
- Only tested in Chromium, without a graphics card. It ran at roughly 10 to 25 frames a second there. I expect a normal laptop to be smooth, but haven't seen it on one.
- With all three plans, the bots finish with 20 or more wood unspent, so late-game wood may be too easy to come by.
- Seal Knoll is the hardest shore for seafolk.

Fonts: Alegreya and Cabin, both under the SIL Open Font License. Licences are in `public/licenses`.
