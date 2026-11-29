# Ember Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/nugian10/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/nugian10/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the make.fun bounty
**best-two-player-fighting-game-20261129-1200** — "Make the best
two-player fighting game". Original characters, art, sounds and code;
nothing is copied from any commercial game.

## The game

**Pyra**, an ember fox spirit, duels **Zeph**, a storm heron spirit, in a
dusk mountain arena. Best of three rounds — first to two round wins takes
the duel. Each round lasts 60 seconds; a fighter at 0 health loses the
round, and on a timeout the fighter with more health wins it.

- **Punch** (fast, short reach), **kick** (slower, longer reach, more
  damage), **block** (hold to guard; a guarded hit deals only 1 chip
  damage), **jump**, and the **Ember Burst** special: spend 25 meter to
  throw a fireball across the arena. Meter builds when you land a hit,
  take a hit, or guard one.
- Health bars, round timer, round-win pips and meter bars on screen;
  hit sparks, screen shake, knockback, hitstun and blockstun; round
  intro ("ROUND 1" / "FIGHT!"), "K.O.!" banner, and a match-winner
  screen. Sound effects are synthesised live with WebAudio — no audio
  files. The arena, fighters and effects are all drawn in canvas 2D.

## Controls

| | Player 1 — Pyra | Player 2 — Zeph |
|---|---|---|
| Move | A / D | Arrow Left / Right |
| Jump | W | Arrow Up |
| Block | S (hold) | Arrow Down (hold) |
| Punch | F | , (comma) |
| Kick | G | . (period) |
| Ember Burst | H (needs 25 meter) | / (slash, needs 25 meter) |
| Pause | P or Esc | P or Esc |

Enter/Space or clicking **START DUEL** starts the match; clicking the
left or right half of the arena during a fight throws a quick jab for
that side's fighter. Clicking or pressing Enter after a match starts a
new duel.

## Play it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome. The game makes **no network
request**: no libraries, no assets, no fonts, no analytics — only its
own local files.

## Screenshots

`screenshots/` holds four JPEGs, each a real render of the game's own
code running in headless Chrome (see `shots.json` for the `?shot=…`
scene each one stages; the first by name is the cover):

1. `1-title.jpg` — title screen
2. `2-fight.jpg` — mid-fight
3. `3-special.jpg` — Zeph's Ember Burst fireball in flight
4. `4-ko.jpg` — "K.O.!" round end

Re-capture them with `./capture.sh [port]` while `node serve.ts`
is running.

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the vendored make.fun library
(`vendor/makefun-game.ts`).

## Files

- `game/index.html` — page shell (canvas + status line)
- `game/src/main.js` — boot, fixed-step loop, screens, screenshot mode
- `game/src/fight.js` — the fight simulation (fighters, moves, rounds)
- `game/src/render.js` — all canvas drawing (arena, fighters, HUD)
- `game/src/input.js` — keyboard + mouse for two players
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/shots.js` — staged screenshot scenes with an autopilot
- `game/src/rng.js` — seeded random generator
- `main.ts`, `serve.ts`, `shots.json`, `capture.sh` — entry tooling

## License

MIT — see `LICENSE`.
