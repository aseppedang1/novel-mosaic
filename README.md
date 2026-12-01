# novel-mosaic

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/aseppedang1/novel-mosaic/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/aseppedang1/novel-mosaic/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game: colourful mosaic tiles rain from the sky, and you control the prism at the bottom of the screen — match its colour to a falling tile, then blast the tile before it reaches the wall.

## Play offline

Open `index.html` in a desktop browser (it loads `main.js`). No internet connection, no build step and no external assets are needed. The game is one self-contained canvas game with WebAudio sound effects generated in code. The entry point required by the bounty is `main.ts` at the root of this repository; `main.js` is the same game as plain JavaScript so it can run directly from `index.html`.

## How to play

- **Move:** `←` / `→` or `A` / `D`, or move the mouse (touch: drag).
- **Shoot:** `Space` or click (hold `Space` to keep firing).
- **Change prism colour:** `C`, `X`, `↑` / `W`, mouse wheel, or right-click. The prism cycles through RUBY, AMBER, JADE, AZURE and VIOLET.
- **Pause:** `P` or `Esc`. **Mute:** `M`.
- **Start / restart:** `Space`, `Enter`, or click.

## Rules

- Shoot a tile with a shot of the **same colour**: +10 points, combo grows.
- Four hits in a row raise the score multiplier, up to x5.
- Shooting a tile of the **wrong colour** resets the combo.
- **Gold stars** (+50) can be shot in any colour.
- **Bombs** cost one life if shot, and are harmless if they reach the ground. Any other tile that reaches the ground costs one life.
- You have 3 lives. Every 1,000 points earns an extra life (max 5).
- Every 20 tiles blasted raises the level: tiles fall faster and spawn more often. Your best score is saved in the browser (localStorage).

## Files

- `main.ts` — the game (single file, plain JavaScript inside a `.ts` file, no TypeScript-only syntax, no dependencies).
- `main.js` — the same game as plain JavaScript for `index.html`.
- `index.html` — loads `main.js` so the game plays offline in a browser.
- `LICENSE` — MIT.

## Run it

```sh
open index.html
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=grcbn8w2&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
