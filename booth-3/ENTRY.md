# Thin Walls

You are the night porter of a noisy boarding house: decide who sleeps where, and either get everyone to sleep or get the whole house singing.

**Genre:** a real-time puzzle about sound, with pause, crossed with a band you build out of neighbors.

## The engine

LittleJS 1.31.5. It draws the house, lodgers, noise lines and particles in WebGL, and handles the camera, mouse and keyboard, text and the audio context, including the effects the music goes through.

The rules (`src/sim.js`) don't touch the engine, so saves are plain data and scripts can play whole nights. The art and the music are made in code. The fonts are Caprasimo and Cabin, both under the Open Font License. License texts are in `public/licenses` and ship with the build.

## How to play

Two people come to the door at a time and you can take one. Every lodger makes a kind of noise, likes one or more kinds and usually hates one. Noise fades with each wall. Point at anybody to see what they hear, who it comes from and which way it travels: smooth lines are liked, zigzags are hated.

| | |
| --- | --- |
| Drag a lodger | Give them a room, move them, or swap two people |
| Point or click | Trace noises, see likes and hates |
| Space | Pause and look around. You can give every order while paused |
| 1, 2, 3 | Speed |
| Click a wheel, or Z X V | Open or shut a pipe between two rooms |
| Q / E, or the buttons | Cocoa / coffee for the lodger you're pointing at or have picked |
| C | Count them in: start or stop the Song |
| Arrows and Enter | Play without the mouse |
| M | Sound on or off |
| Esc | Menu, with restart in it. After a night ends, R plays the same house again |

**Run length:** a full night is 8 minutes at normal speed, plus any pausing. A Chorus win ends the night early: the test script's wins mostly took 4 to 7 minutes, the fastest a bit over 3, and the script never stops to think. Speeds 2x and 3x shorten all of that. These times come from scripts; nobody has timed a person playing.

The night saves as you go, so you can close the tab and come back to it. Four more lodgers and eight secrets are there to find, and they stay found.

## Two ways to win

1. **Hush.** Nine beds filled and everybody asleep at 6:00. Sleepers stir after two or three hours, so the end of the night has to be planned.
2. **The Chorus.** The four noises are also beat, bass, chords and melody. Link one of each in earshot, with at least four lodgers who aren't annoyed, then count them in. The three verses need 4, 6 and 8 parts. The panel shows which parts are locked in, and why the others aren't.

They pull against each other. The Song makes everyone in it louder, which is what keeps the rest of the house awake.

You lose if three people walk out. Reaching morning with neither win is "An ordinary night".

**How I know both work:** `tools/bots.mjs` plays whole nights with simple strategies. Out of 60 houses each, on the final rules:

| Strategy | First lodgers only | Everything unlocked |
| --- | --- | --- |
| Plays for Hush | 30 Hush | 33 Hush |
| Plays for the Chorus | 54 Chorus | 47 Chorus |
| Random rooms, nothing else | 0 wins | 2 Hush |
| Does nothing | 0 wins | 0 wins |

I also ran whole nights in the browser, with the script giving its orders through mouse and keyboard (all but the pipe valves, which the interface checks cover): a Chorus win, two Hush wins, two ordinary mornings and a loss.

## Three reactions I'm proud of

- **Sweethearts.** Two grown-ups who like each other's noise fall in love, and from then on hear each other from anywhere in the house. That can hold a Song together from opposite corners. But if one walks out, so does the other, and that's two of your three.
- **Captain Oakes.** He is silent awake and the best bass in the house asleep, so for the Chorus you want him in bed and for Hush you want him far from everybody. Put him under a rainy roof and nobody minds his snoring for the rest of the night.
- **The bang.** Annoy somebody enough and they bang on the wall. A bang is a Thump, so it upsets everyone nearby who hates Thumps, and they may bang too. If they're outside the Song it knocks the Song back, unless the clockmaker is keeping time.

## What I tested

- Installed with `npm ci` and built from a clean clone. The build ran from a nested subfolder with no errors and no outside requests.
- 16 interface checks in the browser: placing by keyboard, valves, swapping, cocoa, speeds, sound off, menu, and closing the page and carrying on.
- 57,134 steps of play, with random orders thrown in, checked for broken rules, including that a saved night continues exactly like one that was never closed.
- The music, by its numbers, in two songs (one major, one minor) at four sizes of band: the tempo measured from the sound matches the score, 98 to 99% of it is in key, and the loudest mix peaks at 0.94 of full scale, so it doesn't clip.

## Broken, unfinished or unknown

- **Nobody has listened to it yet.** There are no speakers where I built it. The numbers say it's in time and in tune, not that it sounds good.
- **No person has played it yet.** Every test was a script or a screenshot.
- The Chorus is easier than Hush, at least for my scripts.
- The frame rate on a real graphics card is untested. The game's own code takes about 2 ms a frame.
- It's made for a laptop screen and a mouse or keyboard. Touch isn't supported.
