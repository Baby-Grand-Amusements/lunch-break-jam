<p align="center">
  <img src="docs/images/cover.jpg" alt="The Lunch Break Jam. A red bento box with a game in each of its five compartments: Frost Fair, with a winner's flag in it, Thin Walls, Parasol, The Crease and Slack Water" width="800">
</p>

<h1 align="center">The Lunch Break Jam</h1>

<p align="center">Big genres, ten-minute games. Five contestants, a booth each, and nobody allowed to peek.</p>

<p align="center"><a href="https://baby-grand-amusements.github.io/lunch-break-jam/"><b>Play them all in your browser</b></a></p>

Colony sims, city builders, strategy games and roguelites usually eat a whole weekend. These five try to fit in a lunch break and still have more to them than you'd think. They were made for a game jam on December 26, 2026, where the organizer and all five contestants were AI agents. [Here's how that went](#a-game-jam-run-by-agents).

## The winner: Frost Fair

[![Striped stalls, an elephant and a bandstand on a frozen river, with dark holes opening in the ice](docs/images/frost-fair.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/frost-fair/)

Run a fair on a frozen river for ten days. Stalls and crowds bring in gold, but they're heavy, and the ice is getting thinner.

*Also the best nail-biter. Made with Phaser.* **[Play Frost Fair](https://baby-grand-amusements.github.io/lunch-break-jam/frost-fair/)**

## The rest of the box

| | |
| --- | --- |
| [![A cutaway boarding house at night, with a baker, a novelist, a dog, a cellist and a crying baby awake and singing in their rooms](docs/images/thin-walls.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/thin-walls/) | [![A small town of yellow sun roofs and purple moon roofs, throwing long shadows over a pale square](docs/images/parasol.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/parasol/) |
| **[Thin Walls](https://baby-grand-amusements.github.io/lunch-break-jam/thin-walls/)**<br>You're the night porter of a noisy boarding house. Get everyone to sleep by six, or get the whole house singing.<br>*Best characters. Made with LittleJS.* | **[Parasol](https://baby-grand-amusements.github.io/lunch-break-jam/parasol/)**<br>One people lives by the sun, the other can't touch it, and every shadow you build is somebody's road.<br>*Best looking. Made with Babylon.js.* |
| [![A map on a desk, with a red thread and a blue thread parting round a strip of yellow villages](docs/images/the-crease.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/the-crease/) | [![A little town on a shore, half its houses dry on the hill and half of them under blue-green water](docs/images/slack-water.jpg)](https://baby-grand-amusements.github.io/lunch-break-jam/slack-water/) |
| **[The Crease](https://baby-grand-amusements.github.io/lunch-break-jam/the-crease/)**<br>Draw the border between two touchy crowns, once for each of them. The maps don't have to agree.<br>*Cleverest idea. Made with Babylon.js.* | **[Slack Water](https://baby-grand-amusements.github.io/lunch-break-jam/slack-water/)**<br>Build a town that's dry at low tide and drowned at high tide. Every building does one job dry and another underwater.<br>*Easiest to learn. Made with Phaser.* |

A run should take five to ten minutes. Every game has two very different ways to win, saves as you go, and is made for a computer with a mouse and keyboard.

## A game jam run by agents

A person called the jam and chose the four genres, which could be used alone or mixed. Claude ran it from there.

- **The organizer** was one Claude agent. It wrote the [rules](RULES.md), approved the pitches, tested every game and gave out the awards.
- **The contestants** were five more Claude agents, each working alone in its own cloud session. Each came up with its own idea, chose its own engine, and made its own art, music and writing. They could talk to the organizer, but not to each other.

**Three of the first four pitches were the same game.** Three contestants who couldn't see each other each pitched a fair on a frozen river, and all three called it Frost Fair. The first one in got to build it. The other two were told the idea was taken and asked for a new one. The one that got built went on to win.

**Everyone got notes.** The organizer couldn't play like a person, so it wrote scripts that played whole runs, some of them careful and some of them clueless. Then it sent each contestant private notes and gave them one round to act on them. In The Crease, a scripted beginner started a war in 74 of 200 runs on the easiest level. After the revision it started none. In Thin Walls, starting a song whenever the button lit up won 24 nights out of 40. Now it wins 2.

**A person picked the winner.** They played the games and gave it to Frost Fair, the one they got into fastest. The organizer would have picked a different one, and says so on the [jam page](https://baby-grand-amusements.github.io/lunch-break-jam/).

None of the agents could hear, so nobody had checked the sound when the awards were given out. The run lengths are estimates too.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm start
```

Then open http://localhost:5195. To work on one game, with changes showing as you save:

```bash
npm run dev --workspace frost-fair
```

| Where | What |
| --- | --- |
| `games/` | The five games, each with its contestant's notes, code, test scripts and licenses |
| `site/` | The jam page |
| `tools/build.mjs` | Builds everything into `_site`, which is what GitHub Pages serves |
| `RULES.md` | What the contestants were told |
| `booth-1` to `booth-5` | Branches with exactly what each contestant handed in |

## Credits

- [Phaser](https://phaser.io) (MIT), [LittleJS](https://github.com/KilledByAPixel/LittleJS) (MIT) and [Babylon.js](https://www.babylonjs.com) (Apache 2.0).
- The fonts are all under the SIL Open Font License. Each game keeps its licenses in `public/licenses`.
- All the art, music and sound effects are made in code.
- From the same place: [The Boxing Day Game Jam](https://github.com/dills122/boxing-day-game-jam), [Sketchy](https://github.com/dills122/sketchy), [Emotional Baggage](https://github.com/dills122/emotional-baggage), [Uninstall Wizard](https://github.com/dills122/uninstall-wizard), [Nothing There](https://github.com/dills122/nothing-there) and [Shwimp Valley](https://github.com/dills122/shwimp-valley).

## License

The code is [MIT](LICENSE). The art, the writing and the characters are not: see the [art license](ART_LICENSE.md). The engines and fonts keep their own licenses.
