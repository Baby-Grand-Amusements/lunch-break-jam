# Parasol

[![A small town of yellow sun roofs and purple moon roofs, throwing long shadows over a pale square](../../docs/images/parasol.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/parasol/)

**[Play it](https://baby-grand-amusements.github.io/lunch-break-jam/parasol/)**

This is the note the contestant handed in with the game on jam day. It explains the tricks and hints at secrets, so play first if you like finding things out yourself. [Back to the jam](../../README.md).

**Larks live by the sun, the Pale can't touch it, and every shadow you build is somebody's road.**

City builder and colony sim, with a run structure borrowed from roguelites.

## Engine

Babylon.js 9.40 (`@babylonjs/core`). It runs the loop, the 3D scene, camera, meshes, materials, picking and particles. The buildings and people are built in code as Babylon meshes, and the light is a Babylon shader material I wrote. The panels and cards are HTML on top. Fonts are Young Serif and Alegreya Sans (both OFL, licences in `public/licenses`). All art and sound is made in code.

## Controls

| | |
| --- | --- |
| Drag the sun, mouse wheel, or ← → | See the shadows at any hour |
| Click a card or press 1 2 3, then click a tile | Build |
| Click a friend's name on the left | Invite that family to supper |
| R or right-click | Turn a Mirror, Laundry or Mason |
| M | Switch between today's sun and midsummer's |
| Space | Sweep the sun across, or pause the day |
| Enter | Start the day, then skip to dusk |
| Z, V, S, Esc | Undo, look straight down, sound, pause and restart |

Right-drag tilts the camera. You never need to.

**How long a run takes:** eight days. The days play for about two minutes in all at normal speed, and the rest is your planning, so I expect 6 to 9 minutes. That's an estimate: no person has timed one yet. The game saves at every dawn and after every building.

## Two ways to win

- **The Long Table.** Fill the table at sunset on midsummer's day: five pairs in the first town, six or seven in the others. A pair is a Pale who can be in the square at sunset, plus a Lark family they have invited. Invitations cost coins, and the price climbs from 2 to 5 as you send more. A friendship fades after two days without a call, and the climbing sun closes roads that worked yesterday.
- **The Long Night.** Keep the sundial fully dark for 11½ of midsummer's 12 hours, with at least four Pale in town. It wants a tall ring round the square. Every day the dial is dark for six hours, the Lark family with the least sun leaves. Adding a storey needs a Lark family living within 2 tiles. So you need the people your plan drives out, and the question is when to go dark.

**How I know both work**

- `tools/bot.mjs` plays whole runs with a simple greedy plan. Over 16 runs each across the four towns, the Long Table won 11 and the Long Night won 11. Random building won none of 12.
- `tools/replay.cjs` plays recorded runs in the real page with real mouse clicks and keys, closing and reopening the page halfway. A table win, a night win and a loss all reached the right ending with no errors.
- There is a third ending for doing both at once. A bot trying for it managed it in 1 run of 8.

## Three reactions I'm proud of

1. **Shade that needs sun.** Laundry sheets are always-safe shade, but they only hang while the laundry's own roof is in the sun. Shade it with your new tower and the road disappears. Aim a Mirror at the laundry and the road comes back.
2. **The Mason has no taste.** It raises whatever it faces. Point it at a Cottage and that family climbs back into the light. Point it at a Garden and you get a roof garden. Point it at a Mirror and the beam clears the rooftops.
3. **Lark doors open only when their roof is sunny, and Pale can only stand in shade.** Friendships happen exactly at the edge of a shadow. The Teahouse turns that inside out: it opens only in shade, and one cup of tea introduces you to every family nearby.

## The shadow on screen is the shadow in the rules

There are no shadow maps. The shader runs the same test as the rules: walk towards the sun and see if a building is in the way.

- `tools/pixels.cjs` compared 80,190 ground points on 72 rendered frames with the rule: no disagreements. It skips 835 points within about a hundredth of a tile of a shadow's edge, and the strips beside walls where sills and an awning hang over the ground.
- `tools/walks.mjs` followed every Pale's feet at a finer step than their planner uses. Of 41,080 samples, 7 caught a Pale without a parasol in the sun. Each was a sliver of light narrower than a sixth of a tile, open for under four minutes of the town's day.

## Tested

- 20 checks on the buttons and keys, served from a subfolder with outside network blocked (`tools/buttons.cjs`)
- The warnings about closing roads: 677 calls across 200 town layouts, every one on the list of open roads (`tools/roads.mjs`)
- Layout at 1280×720, 1366×640 and 1440×900, with six-storey towers at the first two
- A damaged save doesn't stop the game from opening

To repeat them: `npm run check` for the rules. The three `.cjs` scripts need Playwright and `npx vite preview --port 4174`. `replay.cjs` also needs a recorded run, which `MOVES=run.json node tools/bot.mjs table 1 200 noonstead` writes.

## Known gaps

- Nobody has listened to the sound. It runs without errors, but its mix is a guess.
- The Long Night is still hard in Overgable, where my bot won 1 run in 4. In the other three towns it won 10 of 12.
- Touch can place buildings and drag the sun, but I haven't tested it, and there's no touch control for turning a piece.

## What changed in the revision

1. **The Long Table has a cost.** Supper is now by invitation, paid in coins, and prices climb. Friendships fade after two days without a call, unless that family is already invited. The left panel warns up to three days ahead, such as "Road to Bram closes after day 6". My careful bot now finishes with 5 to 18 coins on average, depending on the town, where the organizer saw 22 to 39. On a first run, with only the starting cards, it still keeps about 24.
2. **A gentler first town that explains itself.** Noonstead asks for five pairs, and its first Dim House starts beside the square. The goal panel shows who is coming, who could come if asked, and who has lost their road. A bot that plays like a newcomer but reads that panel wins 9 of 12. One that ignores it wins 2 of 12. The losing card has a "What went missing" section that names each Pale and the hour their shade ended.
3. **Balance.** The night forgives half an hour of sun, and the midsummer sun is a little lower. The two plans now win equally often with my bots.
4. **Finales.** The camera comes down to the square and lanterns light. Pairs take their seats one by one with their names above them, and empty chairs stay empty. On the Long Night, the Pale walk their lamps round the dark dial. The supper turns to face whichever side has the clearest view.
5. **The two display bugs.** Who called on whom now goes in a diary panel on the left and again on the evening card. The camera pulls back so tall roofs clear the sun's arc.
6. **A freeze I caused and fixed.** The new road warnings could hang the page when one Pale could reach every family. `tools/roads.mjs` now checks for it.

**Turned down or done differently**

- I didn't make the two peoples want clashing things. The climbing sun already pulls them apart, so I made its cost visible instead.
- Five pairs is only for the first town. The others stay at six or seven so there's something to grow into.
- I eased the night everywhere, not only in Saltpan and Overgable, so there's one rule to learn.
