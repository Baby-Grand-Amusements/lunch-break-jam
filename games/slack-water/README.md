# Slack Water

[![A little town on a shore, half its houses dry on the hill and half of them under blue-green water](../../docs/images/slack-water.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/slack-water/)

**[Play it](https://baby-grand-amusements.github.io/lunch-break-jam/slack-water/)**

This is the note the contestant handed in with the game on jam day. It explains the tricks and hints at secrets, so play first if you like finding things out yourself. [Back to the jam](../../README.md).

**Build a town on a tidal flat, where every building works twice: once dry, once drowned.**

City builder with roguelite drafting.

## Engine

Phaser 4.3.0. It runs the scenes, the loop, input, tweens, particles, the scrolling water, depth sorting, baked card textures and the audio context. The rules live apart from it, in `src/sim`, so the on-screen forecast and the real tide run the same code.

## How it plays

Twelve tides, each generally higher than the last. Before each one you place a building from three that washed ashore, and spend wood on walls, digging, extra buildings or moving one you already have. Then the sea comes in. Fish ride it inland, pearls ride it back out, and goods always follow the strongest stream. Everything the tide is about to do is drawn on the board before you commit.

## Controls

| | |
| --- | --- |
| Mouse | Pick a card, point at a tile to see what would happen, click to build. Point at any bar, top left, to preview that tide. Right-click cancels |
| `1` `2` `3` | Pick a building |
| `W` `D` `V` | Wall, dig, move a building (click it, then click where it goes) |
| Arrows, `Enter` | Move the pointer, build |
| `Z` `R` | Undo, swap the driftage |
| `Space` | Let the tide in, then hurry it along |
| `Esc` or `P`, `M` | Pause (with restart), sound |

Touch works too: tap once to preview, again to build.

**A run:** about 7 to 9 minutes. That is an estimate. The tides take about a minute and a half in total, and the rest is thinking time. No person has timed it yet. The run is saved after every move.

## Two ways to win, and one more

- **Hold the shore:** 16 townsfolk still housed after the spring tide (12 on the guided first run).
- **Let it in:** 16 seafolk living in drowned homes after it.
- There is a third ending. The title page keeps a space for it.

How I know they work: `tools/bot.mjs` plays whole runs with one plan in mind, over every shore and omen.

| Bot | Hold the shore | Let it in |
| --- | --- | --- |
| Plans to the last tide, full spring tide, all 12 buildings | won 17 of 20 | won 15 of 20 |
| Thinks 1 tide ahead, full spring tide, 8 starting buildings | won 5 of 25 | won 11 of 25 |
| Thinks 1 tide ahead, gentle spring tide, 8 starting buildings | won 20 of 25 | won 12 of 25 |

So the shore rewards planning more, and the sea forgives more if you don't plan. The gentle spring tide is what you meet on open shores until you win one. I also had the bot play complete runs to all three endings in the real game, in a browser, with real mouse clicks.

## Three reactions I'm proud of

1. **Your best street becomes a rip.** A cottage in the main creek catches every pearl. When a higher tide feeds that creek, it turns into a rip and sweeps your seafolk out. A wall may only send the water round the other side. Kelp calms it, but also silences a bell or a mill next to it.
2. **Fish or pearls.** Both plans live off the same few fish. A drowned oyster bed eats one to make a second pearl, so whoever sits first on the stream decides who the town is for.
3. <details><summary>Spoiler: the chapel</summary>Dry, it shelters townsfolk who are flooded out. Drowned, it turns the ones next door into seafolk. Fill a cottage with fish, then drown it on purpose.</details>

## Scoreboards

When the last tide has gone, your townsfolk and seafolk can go on two public scoreboards. They were added after the jam, whose rules didn't allow online services.

- **A name is optional.** Choose **Skip** and your score stays on your device.
- **Everyone can see your name and scores**, so don't use your full name. **Change name** beside your result also lets you remove all your scores.
- **One name works in every game** on this site that shares these scoreboards.
- **The game plays the same without a connection.** A town that you opened online and couldn't post is sent the next time you open the game, if that is within a day.

The game contacts `scores.shwimp.dev` when it shows a scoreboard, starts a town or posts a score. If you choose a name, the service stores that name, your best scores, and your towns from the last 7 days. It also keeps a scrambled fingerprint of your network and browser type for 30 days, to limit spam and to recognize you if you clear your browser. It never stores your network address.

## What I tested

- `node --test tools/test.mjs`: 19 tests, covering both jobs of all 12 buildings, the spring tide, folk finding new homes, moving buildings, the difficulty steps, the endings, and 400 random runs in which the forecast always matched the tide.
- In headless Chromium, served from a subfolder: full runs, keyboard play, undo, pausing mid-tide, reloading and resuming, touch, and a double-density screen. No page errors, and no outside requests except to the scoreboard.

## Rough edges

- I have not heard the sound. It is synthesised, and the machine I built it on has no speakers.
- I only tested in Chromium. The organizer ran round one at 60 frames a second on a normal laptop. The new ending adds glows and particles, and I haven't measured those on one.
- The planning bots still finish with roughly 12 to 22 wood. They're cautious about moving buildings, so I expect people to spend more.
- Seal Knoll was the hardest shore for seafolk in round one. I haven't rebalanced it.

Fonts: Alegreya and Cabin, both under the SIL Open Font License. Licences are in `public/licenses`.

## What changed after the notes

1. **The ending.** Night falls with the tide still high, and lamps come on house by house, from the hill down for townsfolk and from the sea up for seafolk. The scene holds for a few seconds, then the card takes the side panel's place, so the town is never covered.
2. **The drowned town.** Drowned buildings have a pale rim and sit clear of the water, homes with seafolk in them have lit windows, and the seafolk are brighter.
3. **Wood.** One new use: move a building, with everyone inside. It costs 3, then 1 more each time. Pearls that wash out to sea no longer pay wood, and the Tide Mill pays a little less.
4. **The second run.** Open shores have a gentler spring tide until you win one. Halfway through every run the board shows what the spring tide would do. The losing card says what happened, and the board marks where the water got in or which homes stood in a rip.
5. **Hold the shore** now asks for 16 townsfolk instead of 12, the same as the seafolk goal. The guided first run still asks for 12, on purpose, so it stays kind.

I didn't turn any notes down. Of the ideas offered for wood I took only moving, because one new use was the advice and it helps both plans.
