# Game pictures

Portraits, event scenes, spending art and the title print live in
`src/assets/` and are imported as plain files:

```ts
const files = import.meta.glob<string>('../../assets/events/*.webp', { eager: true, import: 'default' });
import print from '../../assets/title/lightning-express.jpg';
```

Each import gives a URL. `vite build` writes every picture as its own file in
`dist/assets/`, beside the game's script, and the browser fetches a picture
only when the game shows it. Do not add `?inline` to new art: packing pictures
into the script is what filled the old one-page build.

## Builds

| Build | Command | Pictures |
| --- | --- | --- |
| Web and playable link | `npm run build` | separate files in `dist/assets/` |
| Desktop app | `npm run desktop:*` | separate files, served from `dist/` by `desktop/main.cjs` |
| One-file offline copy | `npm run build:single` | packed into `iron-barons.html` |

The playable link is published from the whole `dist/` folder (index.html plus
every file in `assets/`), keeping each file's path. Pictures there load from
the artifact's own files, so the page no longer nears the 16 MiB single-page cap.

`--mode single` (see `vite.config.ts`) inlines every asset as a data URI, and
`scripts/step3j/inline.py` then folds the script and stylesheet into one HTML
file. That copy grows with each new picture, but it is a plain file and has no
size cap.

## Saves

Picture URLs carry a content hash that changes between builds, so never store
one in a save. Saves keep ids (a sitter id, a painted portrait design) and the
game looks the picture up when it draws it. Player-uploaded photos are the
exception: they are shrunk to small data URIs by `shrinkPhoto`.
