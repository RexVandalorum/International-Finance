# The Iron Barons

A strategy game for PC and mobile in which you play a 19th-century financier seeking the greatest fortune of the age.

The design document lives in the project's shared docs. This repository holds the game itself.

## Stack

- **TypeScript + React**, built with **Vite**.
- **Vitest** for tests.
- The game targets PC first. The same web build runs in a browser and as a desktop app made with **Electron** (Windows, Mac and Linux, and later Steam). A simplified mobile interface may come later on the same simulation core.

## Layout

| Path | What it holds |
| --- | --- |
| `src/sim/` | The simulation core: game state, markets, events, scenarios. Plain TypeScript with no UI or browser code, so it can be tested on its own. |
| `src/sim/scenarios/` | One file per playable scenario (city + era). |
| `src/ui/` | The React interface. |
| `desktop/` | The desktop app shell: `main.cjs` opens the built game in its own window, `afterPack.mjs` stamps the icon into the Windows .exe. |

The simulation is deterministic. All randomness comes from a seeded generator whose state is stored in the game state, so the same seed and the same actions always produce the same game.

## Running it

```sh
npm install
npm run dev        # local dev server
npm test           # run the tests
npm run typecheck  # type-check everything
npm run build      # production build in dist/
```

## Desktop app

The desktop app wraps the same `dist/` build, so there is still one game to change. It serves the files from a private `app://` address, keeps saves and settings in the app's own storage, and opens outside links in the player's browser.

```sh
npm run desktop        # build and open the game in an app window
npm run desktop:win    # Windows: release/Iron-Barons-<version>.exe (one file) and a .zip
npm run desktop:mac    # Mac: release/Iron-Barons-Mac-<arch>-<version>.zip (Apple silicon and Intel)
npm run desktop:linux  # Linux: release/Iron-Barons-<version>-amd64.deb (installer, works on Mint and Ubuntu) and an .AppImage
```

All of these can be built from Linux. The Mac copies are not signed with an Apple developer ID, so a freshly downloaded copy needs `xattr -cr "/Applications/The Iron Barons.app"` once before it opens. A signed and notarized Mac build needs a Mac and an Apple developer account.

Saves made in the browser and in the app are kept apart. To move a game across, use "Download as a file" in one and "Load from a file" in the other.
