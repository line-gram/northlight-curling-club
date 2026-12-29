# Northlight Curling Club

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/line-gram/northlight-curling-club/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/line-gram/northlight-curling-club/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete curling match that plays offline in a desktop browser.
Four ends against the teal rink, eight stones a side per end, on a
pebbled sheet seen from above: hack, hog lines, guards, the house,
brush trails behind every swept stone, and a club scoreboard that
always shows the end, the hammer and the score.

## Play

Serve the `game/` folder with any static HTTP server, or from this repo:

```sh
node serve.ts        # then open http://localhost:8080
```

- **Mouse** aim, **wheel / W / S** set the weight
- **Q / E** choose the handle (curl up-sheet or down-sheet)
- **1 / 2 / 3** guard, draw or takeout weight
- **Space** deliver — then **hold Space** (or the mouse) to sweep:
  brooms stretch the stone farther and hold its line straighter,
  until the sweepers' stamina runs out
- **F** fast-forward, **N** sound, **R** rematch

Draws curl late and swing in behind guards, takeouts clear the house
and roll to cover, the free-guard-zone rule protects early guards,
hogged stones come off, only the closest team's stones count, and
the hammer — last stone — passes to the team that did not score.
The teal skip reads the house and simulates candidate draws, guards,
freezes and takeouts with the same physics before calling its shot,
at three difficulty levels (Club, Sharp, Pro).

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/config.js` — rink geometry, teams, weights, ice constants
- `game/src/physics.js` — sliding, curl, sweeping, collisions, scoring
- `game/src/ai.js` — the teal skip: position evaluation and shot search
- `game/src/render.js` — ice, house, stones, curlers, brush trails, scoreboard
- `game/src/audio.js` — synthesized rumble, clacks, broom swish, chimes
- `game/src/shots.js` — staged screenshot moments (`?shot=cover|aim|takeout|score`)
- `game/src/main.js` — match flow, turns, input, sweeping stamina
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four staged moments of the real game

No build step, no network requests, no external assets. MIT licensed.
