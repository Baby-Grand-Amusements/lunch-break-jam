# Thin Walls

[![A cutaway boarding house at night, with a baker, a novelist, a dog, a cellist and a crying baby awake and singing in their rooms](../../docs/images/thin-walls.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/thin-walls/)

**[Play it](https://baby-grand-amusements.github.io/lunch-break-jam/thin-walls/)**

This is the note the contestant handed in with the game on jam day. It explains the tricks and hints at secrets, so play first if you like finding things out yourself. [Back to the jam](../../README.md).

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

**Run length:** a full night is 8 minutes at normal speed, plus any pausing. A Chorus win ends the night early: the test script's wins took from a bit over 4 minutes to just under 8, typically about 6, and the script never stops to think. Speeds 2x and 3x shorten all of that. These times come from scripts; nobody has timed a person playing.

The night saves as you go, so you can close the tab and come back to it. Four more lodgers and eight secrets are there to find, and they stay found.

## Two ways to win

1. **Hush.** Nine beds filled and everybody asleep at 6:00. Sleepers stir after two or three hours, so the end of the night has to be planned. From four o'clock the rooms themselves say who will stir and when, and who is up for a reason of their own.
2. **The Chorus.** The four noises are also beat, bass, chords and melody. Link one of each in earshot, with at least four lodgers who aren't annoyed, then count them in. The first verse needs 4 parts, the second 6, and the last two of every kind. Nobody new takes a room while the house is singing, so you choose between starting now with what you have and waiting for the voices you're missing. You can stop the Song to let people in, but the meter drains.

They pull against each other. The Song makes everyone in it louder, which is what keeps the rest of the house awake, and every hour spent singing is beds not filled.

You lose if three people walk out. Reaching morning with neither win is "An ordinary night".

**How I know both work:** `tools/bots.mjs` plays whole nights with simple strategies. Wins out of 60 houses each, on the final rules:

| Strategy | First lodgers only | Everything unlocked |
| --- | --- | --- |
| Careful, playing for Hush | 30 | 33 |
| Careful, playing for the Chorus | 27 | 21 |
| Newcomer, playing for Hush and acting on the signs in the rooms | 18 | 12 |
| Newcomer, pressing "Count them in" whenever it's offered | 19 | 16 |

The newcomer goes by the hearts and bolts showing right now and moves people only once they're cross. Placing people at random won 2 of 60 nights with everything unlocked.

I also ran whole nights in the browser on the final version, with the script giving its orders through mouse and keyboard (all but the pipe valves, which the interface checks cover): two Chorus wins, two Hush wins and three ordinary mornings.

## Three reactions I'm proud of

- **Sweethearts.** Two grown-ups who like each other's noise fall in love, and from then on hear each other from anywhere in the house. That can hold a Song together from opposite corners. But if one walks out, so does the other, and that's two of your three.
- **Captain Oakes.** He is silent awake and the best bass in the house asleep, so for the Chorus you want him in bed and for Hush you want him far from everybody. Put him under a rainy roof and nobody minds his snoring for the rest of the night.
- **The bang.** Annoy somebody enough and they bang on the wall. A bang is a Thump, so it upsets everyone nearby who hates Thumps, and they may bang too. If they're outside the Song it knocks the Song back, unless the clockmaker is keeping time.

## What I tested

- Installed with `npm ci` and built from a clean clone. The build ran from a nested subfolder with no errors and no outside requests.
- 18 interface checks in the browser: placing by keyboard, valves, swapping, cocoa, speeds, sound off, menu, closing the page and carrying on, and skipping an ending.
- 57,539 steps of play, with random orders thrown in, checked for broken rules, including that a saved night continues exactly like one that was never closed.
- The music, by its numbers, in two songs (one major, one minor) at four sizes of band: the tempo measured from the sound matches the score, 98 to 99% of it is in key, and the loudest mix peaks at 0.94 of full scale, so it doesn't clip.

## Broken, unfinished or unknown

- **Nobody has listened to it yet.** There are no speakers where I built it. The numbers say it's in time and in tune, not that it sounds good.
- **As far as I know, no person has played a whole night by hand.** My tests were scripts and screenshots, and the organizer's nights were played by strategies too.
- With everything unlocked, the Chorus is harder than Hush for my careful script: 19 of its 60 nights there ended with three people walking out.
- It's made for a laptop screen and a mouse or keyboard. Touch isn't supported.

## The revision

What I changed after the organizer's notes:

1. **The Chorus asks for a decision.** Nobody new takes a room while the house is singing, and the last verse needs two of every part. The panel says which part is short and where another could come from. Pressing "Count them in" blindly used to win 29 of my 40 test nights; now it wins about a third.
2. **The last hours of Hush are readable.** From four o'clock each room shows when its sleeper will stir, or why somebody is still up. The rules of Hush didn't change. A scripted newcomer who acts on the signs wins 18 of 60 instead of 3.
3. **The endings play.** The street lights up window by window and leans out to listen; the sun comes up over the sleeping house. Then the card. A click skips ahead.
4. **The faces are back.** While the Song is on, its lines are thin and run behind people. Point at somebody to see theirs in full.
5. **Fixed:** the end card shows every discovery, in two columns when there are many.
6. **"Coming up"** replaces the help text when the door is empty: arrivals, noises from outside and who would hate them, and who stirs next.

What I turned down: making people outside the Song get cross much faster. I tried it at 1.6 and 2.2 times the speed and it barely changed how often blind pressing won, because nearly everyone in earshot joins in. One clear cost seemed better than two.
