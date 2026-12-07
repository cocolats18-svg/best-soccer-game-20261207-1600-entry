# Harbour Lights Cup

[![Make the best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/cocolats18-svg/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/cocolats18-svg/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

**Harbour Lights Cup** is a five-a-side soccer game played under the lights: the Coral Strikers take on the Teal Rovers in a two-minute match, first to three goals. Pass to shape a move, sprint to beat a press, and shoot before the keeper closes you down — stamina matters, so a tired player runs slower. The crowd jumps when a goal goes in, confetti falls at full time, and the match can be replayed with one key.

## How to play

- **Move:** WASD / arrow keys, or click anywhere on the pitch to run there
- **Pass:** X (finds the teammate furthest up the pitch)
- **Shoot:** Space (the ball rises and dips)
- **Sprint:** hold Shift (drains stamina; rest to recover)
- **Kick off / play again:** Enter or click

You always control the home outfielder nearest the ball; the rest of both teams play themselves — the away side presses, the keeper steps out when danger comes close, and your teammates spread out to offer a pass.

## How to run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network requests — the game is plain static files under `game/`, with synthesised sound (no audio files).

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning numbers, teams, pitch
- `game/src/random.js` — seeded RNG for deterministic screenshots
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised kicks, whistles and crowd noise
- `game/src/physics.js` — ball movement, bounces, goals
- `game/src/players.js` — squads, stamina, AI positioning and pressing
- `game/src/match.js` — phases, clock, goals, passing and shooting
- `game/src/render.js` — pitch, crowd, kits, ball, scoreboard, overlays
- `game/src/shots.js` — staged `?shot=start|play|end&seed=1` states
- `game/src/main.js` — boot and game loop

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
