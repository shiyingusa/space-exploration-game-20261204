# Starlight Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/shiyingusa/space-exploration-game-20261204/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/shiyingusa/space-exploration-game-20261204/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the make.fun bounty
"Make the best space exploration game" (best-space-exploration-game-20261204-1200).

Chart the unmapped star system **Kepler's Wake**: pilot a survey ship between
six planets and three anomalies, scan them to fill the star chart, mine
asteroids for ore, land your rover on planet surfaces to collect samples,
and manage fuel, hull and oxygen. Finish the chart and bring it home to
Waystation Kestrel to win.

## How to play

- **W / ↑** thrust, **A/D or ←/→** steer, **S / ↓** brake.
- **Click a planet** (in space, or in the Reachable Planets list) to set an
  autopilot course.
- **Hold SPACE** near a planet, anomaly or asteroid to scan / mine it.
- **E** near a planet to land the rover; drive with **←/→**, hold **SPACE**
  near a sample to collect it, **E** again to launch back to the ship.
- **P** pause (ENTER resumes), **R** restart, **ENTER** start / play again.
- Gas giants refuel the ship when scanned; the waystation refuels, resupplies
  oxygen and repairs hull when you fly close to it.

## Lose conditions

Hull at 0 (asteroid impacts), oxygen at 0, or fuel at 0 while drifting.

## Run it locally

```
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in a desktop browser. No build step, no network
requests — the game is static files under `game/`.

## Play-test and screenshots

```
node shots.mjs       # headless Chromium play-test + 4 screenshots
```

## Entry

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` via `buildDossier` from the
platform-supplied `vendor/makefun-game.ts` (copied unchanged from the
competition kit).
