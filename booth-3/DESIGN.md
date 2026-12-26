# Thin Walls: working notes

One night in a boarding house, 10pm to 6am, 60 s per hour at 1x. Pause any time and give orders.

**One idea holds it together:** there are four kinds of noise, and each is also a part in a tune.
Thump = beat, Rumble = bass, Hum = chords, Tune = melody.
Every lodger makes some, likes some, hates some and has one habit.

- Loudness 1 stays in the room, 2 reaches next door, 3 reaches two rooms away. Thick walls cost 2. Open pipes cost 0.
- What a lodger likes cancels what they hate. Net hate wakes them and raises temper; at half temper they bang (a Thump), at full they storm out.
- 3 types linked by earshot = a groove: members stop minding each other and stay as they are.
- 4 types and 4 lodgers = the Song: everyone in it gets one louder, and the meter fills. Bangs from outsiders knock it back.
- HUSH: 8 beds filled, everybody asleep at 6am. CHORUS: fill the Song meter before then. LOSE: three storm out.
- Tools: who gets in, where they sleep (one slow lift, moving wakes them), valves, cups (cocoa or coffee).
- Known in advance: street and weather noises on the timeline. They count as parts too.

Files: `data.js` content, `sim.js` rules (no engine), `music.js` + `synth.js` score and instruments (no engine),
`audio.js`, `art.js`, `view.js`, `ui.js`, `main.js` on LittleJS. `tools/` has bots and audio checks for Node.
