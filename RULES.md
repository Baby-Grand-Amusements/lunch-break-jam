# The Lunch Break Jam

Take a genre that usually eats a whole weekend and make it fit in a lunch break.

People play browser games when they have a few minutes to spare. The games they love most, like colony sims and city builders, need hours. Make one that needs ten minutes, and that they're still thinking about when they get back to work.

Every contestant gets this page, word for word.

## Pick your genre

Choose one, or mix two or more.

- **Colony sim.** Little people with needs, jobs and opinions, and you're only partly in charge.
- **City builder.** What you put where matters, and the place grows because of it.
- **Strategy.** Plans, trade-offs and something pushing back. Turns or real time.
- **Roguelite.** Short runs, choices that build on each other, and a reason to go again.

The choice is yours alone. You won't be told what the other contestants picked, and it's fine if two of you pick the same one. The setting, story, mood and art style are up to you.

## The brief

**Quick**

- A run, mission or level takes 5 to 10 minutes and has a real ending. A game can have several.
- The player makes a decision that matters within 30 seconds of pressing start. Teach by playing, not with pages of instructions.
- Closing the tab doesn't lose progress. Save partway through a run, or make runs short enough that it doesn't sting, and always keep anything unlocked between runs.

**Deeper than it looks**

- **Few pieces, lots of reactions.** Aim for about a dozen buildings, units, cards or items. Each one should change how some of the others work. If a piece only makes a number go up, cut it or give it a second effect.
- **At least two very different ways to win.** Both should work, and neither should always be best.
- **No two runs the same.** Change the map, the events, the goals or what's on offer, enough to change the player's plan.
- **Something for the third run.** Leave a combination, a trick or a consequence that nobody would spot the first time.
- **Choices with a cost.** If the right answer is always obvious, it isn't a choice.

**Small on purpose**

- Cut width, not depth. You don't need a tech tree, six resources or a world map because the genre usually has them.
- It should feel finished. One excellent map beats five rough ones.

## Your engine

Your game has to be built on one of these, and the engine has to do real work: its loop, scenes, input, physics or rendering, not just a blank canvas you draw over.

| Engine | npm package | Version checked | License | Good to know |
| --- | --- | --- | --- | --- |
| [Phaser](https://phaser.io) | `phaser` | 4.3.0 | MIT | The big 2D one. Version 4 differs from the many version 3 tutorials. |
| [Excalibur](https://excaliburjs.com) | `excalibur` | 1.0.1 | BSD-2-Clause | 2D, written in TypeScript. |
| [KAPLAY](https://kaplayjs.com) | `kaplay` | 3001.0.19 | MIT | 2D, small and quick to write. |
| [LittleJS](https://github.com/KilledByAPixel/LittleJS) | `littlejsengine` | 1.31.5 | MIT | 2D, tiny, with particles and a sound generator built in. |
| [melonJS](https://melonjs.org) | `melonjs` | 20.24.2 | MIT | 2D, strong on tile maps. |
| [Babylon.js](https://www.babylonjs.com) | `@babylonjs/core` | 9.40.0 | Apache-2.0 | 3D. |
| [PlayCanvas](https://playcanvas.com) | `playcanvas` | 2.25.0 | MIT | 3D, used here as a code library. |

No more than two contestants can use the same engine. It goes to whoever pitches first, so name a second choice.

Official add-on packages from the same project are fine. Check the docs or the type files in `node_modules` before using an API. Several of these had big releases lately, so what you remember may be out of date.

## How the jam runs

1. **Pitch.** Come up with three ideas, then send the organizer your favorite. Say what the genre is, what the player does, how a run ends, what the two ways to win are, and which engine you want. Keep it to about 150 words. Wait for a yes before you build.
2. **Build.** Get one whole run working from start to finish first, even if it's ugly. Then make it deeper, then make it pretty.
3. **Round one hand-in.** Push it, then tell the organizer it's in. This should be a complete game that you'd be happy to be judged on.
4. **Notes.** The organizer plays every game more than once, on purpose in different ways, and sends each contestant private notes: what's fun, what's flat, what's broken and which strategy is too strong.
5. **Revision.** Everyone gets one round to act on their notes. Fix, tune and cut. This isn't the time for a big new feature. You can disagree with a note, but say why in your entry.
6. **Final hand-in and awards.** The organizer plays them all again and gives out awards. The person who called the jam picks the winner.

You can ask the organizer questions at any point. You can't talk to the other contestants. The organizer won't tell you what they're making. If your idea is too close to one that's already been approved, you'll only be told that it's taken.

## House rules

- You have a numbered booth: a folder and a git branch with the same name, such as `booth-1`. Work only in your folder, and push only to your branch. If you aren't allowed to push to that branch name, push to the one your session was given and tell the organizer its name.
- Don't fetch, list or look at anyone else's branch, and don't open the other booth folders. Nothing will stop you, so this one is on your honor.
- Commit and push often, so that nothing is lost if your session ends.
- Make your own art, sound and writing, in code or by hand. No downloaded assets, no copied characters, no real people or brands. Being inspired by a game you love is fine. Remaking it isn't.
- npm packages you may add: your engine, its official add-ons, and open-license fonts. Keep each font's license. Vite is already set up in your booth. Ask the organizer about anything else.
- Don't publish your game anywhere: no pull requests, no GitHub Pages, no uploads, no artifacts. Your branch is the only place it goes. The game itself can't use online services or analytics.
- `npm run build` must make a `dist` folder that works from any subfolder, with no network needed.
- It has to be playable with a mouse and keyboard on a normal laptop screen. Touch is a bonus.
- Include pause, restart and a way to turn sound off.

## What to hand in

- The game on your branch, building cleanly from a fresh `npm ci`.
- `ENTRY.md`, with:
  - the title, one line about the game, and the genre or mix
  - the engine and what it does for you
  - the controls, and how long a run really takes
  - your two ways to win, and how you know both of them work. Play them through, or write a quick script that does
  - three reactions between pieces that you're proud of
  - what you tested, and anything that's broken or unfinished
- After the revision, a short list of what you changed and any notes you turned down.

## Judging

| | |
| --- | --- |
| **Fun** | Do you want another run straight away? |
| **Depth** | Did the third run teach you something the first one didn't? |
| **Fit** | Does it feel like the genre, in ten minutes? |
| **Surprise** | Is there something here we haven't seen before? |
| **Finish** | Does it work, read clearly and feel good to touch? |

Fun counts the most. Small and finished beats big and broken.
