# Parasol

**Larks live by the sun, the Pale can't touch it, and every shadow you build is somebody's road.**

City builder and colony sim, with a run structure borrowed from roguelites.

## Engine

Babylon.js 9.40 (`@babylonjs/core`). It runs the loop, the 3D scene, camera, meshes, materials, picking and particles. The buildings and people are built in code as Babylon meshes, and the light is a Babylon shader material I wrote. The panels and cards are HTML on top. Fonts are Young Serif and Alegreya Sans (both OFL, licences in `public/licenses`). All art and sound is made in code.

## Controls

| | |
| --- | --- |
| Drag the sun, mouse wheel, or ← → | See the shadows at any hour |
| Click a card or press 1 2 3, then click a tile | Build |
| R or right-click | Turn a Mirror, Laundry or Mason |
| M | Switch between today's sun and midsummer's |
| Space | Sweep the sun across, or pause the day |
| Enter | Start the day, then skip to dusk |
| Z, V, S, Esc | Undo, look straight down, sound, pause and restart |

Right-drag tilts the camera. You never need to.

**How long a run takes:** eight days. The days play for about two minutes in all at normal speed, and the rest is your planning, so I expect 6 to 9 minutes. That's an estimate: no person has timed one yet. The game saves at every dawn and after every building.

## Two ways to win

- **The Long Table.** Seven pairs at supper on midsummer's day. Each Pale who can reach the square through shade by sunset brings one Lark family they know. It wants many homes, sun on roofs and low, linked shadows.
- **The Long Night.** The sundial stays fully dark for all twelve hours of midsummer, with at least four Pale in town. It wants a tall ring round the square. Every day the dial is dark for six hours, the Lark family with the least sun leaves. Adding a storey needs a Lark family living within 2 tiles. So you need the people your plan drives out, and the question is when to go dark.

**How I know both work**

- `tools/bot.mjs` plays whole runs with a simple greedy plan. Over 16 runs each across the four towns, it won 15 with the Long Table and 9 with the Long Night. Random building won none of 12.
- `tools/replay.cjs` takes one winning run of each kind and plays it in the real page with real mouse clicks and keys, closing and reopening the page halfway. Both reach the right ending with no errors.
- There is a third ending for doing both at once. A bot trying for it managed 1 run in 4.

## Three reactions I'm proud of

1. **Shade that needs sun.** Laundry sheets are always-safe shade, but they only hang while the laundry's own roof is in the sun. Shade it with your new tower and the road disappears. Aim a Mirror at the laundry and the road comes back.
2. **The Mason has no taste.** It raises whatever it faces. Point it at a Cottage and that family climbs back into the light. Point it at a Garden and you get a roof garden. Point it at a Mirror and the beam clears the rooftops.
3. **Lark doors open only when their roof is sunny, and Pale can only stand in shade.** Friendships happen exactly at the edge of a shadow. The Teahouse turns that inside out: it opens only in shade, and one cup of tea introduces you to every family nearby.

## The shadow on screen is the shadow in the rules

There are no shadow maps. The shader runs the same test as the rules: walk towards the sun and see if a building is in the way.

- `tools/pixels.cjs` compared 80,252 ground points on 72 rendered frames with the rule: no disagreements. It skips 828 points within about a hundredth of a tile of a shadow's edge.
- `tools/walks.mjs` followed every Pale's feet at a finer step than their planner uses. Of 46,600 samples, one caught a Pale without a parasol in the sun, for a quarter of a step at a moving edge.

## Tested

- 18 checks on every button and key, served from a subfolder with outside network blocked (`tools/buttons.cjs`)
- Layout at 1280×720, 1366×640 and 1440×900
- A damaged save no longer stops the game from opening

To repeat them: `npm run check` for the rules. The three `.cjs` scripts need Playwright and `npx vite preview --port 4174`.

## Known gaps

- I could only run it on a software renderer, where it managed 20 to 30 frames a second at reduced quality. It should be smooth on a real laptop, and it lowers its own quality if it isn't, but I haven't seen it on one.
- Nobody has listened to the sound. It runs without errors, but its mix is a guess.
- The Long Table is the safer plan for a careful player, and it can leave spare coins at the end.
- Touch can place buildings and drag the sun, but I haven't tested it, and there's no touch control for turning a piece.
