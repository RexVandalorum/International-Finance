# International Finance

A strategy game for PC and mobile in which you play a 19th-century financier seeking the greatest fortune of the age.

The design document lives in the project's shared docs. This repository holds the game itself.

## Stack

- **TypeScript + React**, built with **Vite**.
- **Vitest** for tests.
- The game targets PC first. The web build will be packaged with **Tauri** as a desktop app (Windows and Mac, including Steam). A simplified mobile interface may come later on the same simulation core.

## Layout

| Path | What it holds |
| --- | --- |
| `src/sim/` | The simulation core: game state, markets, events, scenarios. Plain TypeScript with no UI or browser code, so it can be tested on its own. |
| `src/sim/scenarios/` | One file per playable scenario (city + era). |
| `src/ui/` | The React interface. |

The simulation is deterministic. All randomness comes from a seeded generator whose state is stored in the game state, so the same seed and the same actions always produce the same game.

## Running it

```sh
npm install
npm run dev        # local dev server
npm test           # run the tests
npm run typecheck  # type-check everything
npm run build      # production build in dist/
```
