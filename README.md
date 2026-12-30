# Button & Broom — Aurora Curling Club

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![GitHub · kristinwinfredgi705-ship-it/make-fun-curling-game](https://img.shields.io/badge/GitHub-kristinwinfredgi705--ship--it%2Fmake--fun--curling--game-181717?logo=github)](https://github.com/kristinwinfredgi705-ship-it/make-fun-curling-game)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An original curling game built for make.fun's "Make the best curling game"
bounty ($100, 50 paid places). One static page, no libraries, no network
requests: every picture is drawn with Canvas 2D and every sound is
synthesised with WebAudio.

## The game

You skip **Aurora** (teal) against the **Ember** CPU (amber) over **4 ends**,
6 stones a side per end, alternating throws. The team closest to the button
scores one point for each of its stones nearer than the opponent's best;
whoever scores gives up the **hammer** (last stone) for the next end.

- **Aim** with the mouse or `↑`/`↓` — the dotted line previews the curl and
  where the stone would rest on empty ice.
- **Weight**: hold mouse/`Space` to charge, release to deliver. Draw weight
  sits low on the meter; heavy weight is a take-out.
- **Turn**: `Q` in-turn (bends up) / `E` out-turn (bends down). The bend
  grows late in the slide, as on real ice.
- **Sweep**: hold `Space`, hold the mouse, or rub it while your stone
  slides — sweeping stretches the stone longer and straighter, leaving a
  shining brush trail. `P` pause, `R` restart, `M` mute, `1/2/3` difficulty.
- Touch works too: drag to aim, press-hold-release to deliver, hold to sweep.

Under the hood: ice friction, spin-driven curl, elastic stone-on-stone
collisions with take-outs and freezes, the hog-line rule, guards, standard
end scoring with hammer passing, and a CPU skip that reads the house and
calls draws, guards, freezes and take-outs at three difficulties
(Club / Provincial / Championship).

## Run it

Double-click `game/index.html` — it opens in desktop Chrome and plays
straight from the file, no server needed. Or serve it locally:

```sh
node serve.ts
# then open http://localhost:8080
```

Screenshots live in `screenshots/` (1-cover, 2-aim, 3-sweep, 4-trophy; the
first by name is the cover). They are real renders of the game's own code:
each is staged by `?shot=cover|aim|sweep|end&seed=7`, which sets up a real
end position, plays the thrown stone forward with the real physics and
freezes the frame (see `shots.json` and `game/src/shots.js`).

Source is split by job: `game/src/config.js` (sheet geometry and tuning),
`physics.js` (friction, curl, sweeping, collisions), `ai.js` (the CPU skip
and end scoring), `render.js` (the aurora-lit sheet, stones, brush trail
and scoreboard), `audio.js` (synthesised granite clicks and slide rumble),
`main.js` (match flow and input) and `shots.js` (screenshot staging).

## How the entry is built

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.
