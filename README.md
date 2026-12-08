# Road to Glory: Full Season

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 5v5 soccer game that plays offline in a desktop browser —
no build step, no network requests, no assets beyond its own code.

## The game

You are Raka Pratama (#9) of **Nusantara Stars**, chasing the **Liga Cakrawala**
title across a **full season**: a 5-team round robin, four league matches, and a
live league table that updates after every game.

- **Full-season career** — round-robin fixtures, standings by points, goal
  difference and goals scored, and a trophy if you finish top.
- **Morale** — wins lift team morale, defeats dent it; morale feeds stamina
  regeneration and sharpness on the pitch.
- **Skill-point upgrades** — wins earn +3 points (draws +1) to spend between
  matches on speed, shooting, or stamina.
- **Golden goal** — a drawn match goes to 30 seconds of golden-goal overtime;
  the next goal wins it on the spot.
- **Real match play** — passing, pressing, shooting with rising shots,
  stamina and sprinting, tackling, a diving keeper, a reacting crowd, and
  synthesized WebAudio sound (no audio files).

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move the highlighted player |
| X | Pass |
| Space / J | Shoot (Space also confirms menus) |
| Shift | Sprint (drains stamina) |
| 1 / 2 / 3 | Buy speed / shot / stamina upgrade on the league screen |
| P | Pause |

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. Screenshots are staged
scenes of the real game (`?shot=play|goal|table|champions&seed=1`).

## Structure

- `game/src/config.js` — tuning, teams, pitch, palette
- `game/src/random.js` — seeded RNG
- `game/src/input.js` — keyboard + pointer
- `game/src/sound.js` — WebAudio synth
- `game/src/league.js` — round-robin fixtures, table, simulated results
- `game/src/career.js` — season state, morale, skill points, upgrades
- `game/src/match-core.js` — clock, phases, goals, golden goal
- `game/src/match-physics.js` — ball, dribbling, passing, shooting, saves
- `game/src/match-ai.js` — team AI and autopilot
- `game/src/match-render.js` — pitch, players, ball, HUD, banners
- `game/src/screens.js` — title, table, upgrades, full-time, champions
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — loop and screen state machine

## License

MIT — see [LICENSE](LICENSE).
