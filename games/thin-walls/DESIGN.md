# Thin Walls: working notes

One night in a boarding house, 10pm to 6am, 60 s per hour at 1x. Pause any time and give orders.

**One idea holds it together:** there are four kinds of noise, and each is also a part in a tune.
Thump = beat, Rumble = bass, Hum = chords, Tune = melody.
Every lodger makes some, likes some, hates some and has one habit.

- Loudness 1 stays in the room, 2 reaches next door, 3 reaches two rooms away. Brick walls cost 2. Open pipes cost 0.
- What a lodger likes cancels what they hate. What is left over wakes them and raises their temper; at half temper they bang on the wall (a Thump), at full they walk out.
- Sleepers stir by themselves after about two to three hours. Cocoa in bed gives a deep sleep that lasts five.
- **Hush:** 9 beds filled, everybody asleep at 6am.
- **The Chorus:** link all four types in earshot with 4 lodgers who are not annoyed, then count them in. Verse one needs 4 parts, verse two 6, verse three two of every kind. Nobody new takes a room while they sing, so when to count in is the decision. Taps, lamps, trains and rain count as parts. Members stop minding each other and get one louder, which is also how the Song upsets everyone outside it. Bangs from outsiders knock it back.
- From four o'clock every room says who will stir before six, or why somebody is still up.
- **Lose:** three walk out. Dawn with neither win is an ordinary night.
- Tools: who gets in, where they sleep (one slow lift, moving wakes them), valves, cups (cocoa or coffee).
- Street and weather noises are on the timeline from the start.

Files: `data.js` content, `sim.js` rules (no engine), `music.js`, `synth.js`, `mixspec.js` score, instruments and levels (no engine),
`audio.js`, `art.js`, `view.js`, `ui.js`, `main.js` on LittleJS.
`tools/`: `bots.mjs` win rates, `length.mjs` run length, `pace.mjs` how busy each hour is, `invariants.mjs` rule checks, `audiocheck.mjs` music by numbers, `seeds.mjs` first house.
