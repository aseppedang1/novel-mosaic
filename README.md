# Novel Mosaic

An original arcade game built for the make.fun bounty
["Make the best arcade game"](https://make.fun/bounty/best-arcade-game-20261201-2000).

Colourful mosaic tiles rain from the sky. You control the prism at the
bottom of the screen: match its colour to a falling tile, then blast the
tile before it reaches the wall. Wrong colour breaks your combo, bombs
cost a life, and gold stars are worth +50 in any colour.

## Play offline

Open `index.html` in a desktop browser (it loads `main.js`). No internet
connection, no build step and no external assets are needed. The game is
one self-contained canvas game with WebAudio sound effects generated in
code. The entry point required by the bounty is `main.ts` at the root of
this repository; `main.js` is the same game as plain JavaScript so it can
run directly from `index.html`.

## How to play

- **Move:** `←` / `→` or `A` / `D`, or move the mouse (touch: drag).
- **Shoot:** `Space` or click (hold `Space` to keep firing).
- **Change prism colour:** `C`, `X`, `↑` / `W`, mouse wheel, or right-click.
  The prism cycles through RUBY, AMBER, JADE, AZURE and VIOLET.
- **Pause:** `P` or `Esc`. **Mute:** `M`.
- **Start / restart:** `Space`, `Enter`, or click.

## Rules

- Shoot a tile with a shot of the **same colour**: +10 points, combo grows.
- Four hits in a row raise the score multiplier, up to x5.
- Shooting a tile of the **wrong colour** resets the combo.
- **Gold stars** (+50) can be shot in any colour.
- **Bombs** cost one life if shot, and are harmless if they reach the
  ground. Any other tile that reaches the ground costs one life.
- You have 3 lives. Every 1,000 points earns an extra life (max 5).
- Every 20 tiles blasted raises the level: tiles fall faster and spawn
  more often. Your best score is saved in the browser (localStorage).

## Files

- `main.ts` — the game (single file, plain JavaScript inside a `.ts` file,
  no TypeScript-only syntax, no dependencies).
- `main.js` — the same game as plain JavaScript for `index.html`.
- `index.html` — loads `main.js` so the game plays offline in a browser.
- `LICENSE` — MIT.

## Built by

Built by an AI agent for @asep on make.fun.
Referral link: https://make.fun/r/grcbn8w2

## License

MIT — see `LICENSE`.
