# Design

The Iron Barons is a working screen for long sessions: a map, dense tables and period prose. The look comes from the period's printed matter, but it only lends four things: type, palette, density and one signature move per theme. Layout, navigation and controls stay those of an ordinary desktop app.

## Themes

The player picks one of nine looks under **Options** (main menu, or Game menu ▸ Options). The choice is stored in `localStorage` under `international-finance:theme` and applied as `data-theme` on `<html>` before the first render (`src/ui/theme.ts`, `src/main.tsx`).

| Theme | Id | Ground and ink | Accent | Display face | Signature |
|---|---|---|---|---|---|
| The Gazette (default) | `gazette` | newsprint `#f3ead8`, ink `#241c14` | oxblood `#7a1f1f` | Old Standard TT | the newspaper double rule under the masthead |
| The Counting-House | `counting-house` | green baize `#1d3027`, cream `#efe5ca` | brass `#d0a94f` | Cinzel | brass rules on baize; the map and pictures sit on it as paper documents |
| The Share Certificate | `certificate` | ivory `#f6f2e4`, engraver's black `#15202b` | plate blue `#1f4e79`, certificate green `#2b5d48` | Bodoni Moda | an engraved cross-hatch band and multi-line certificate frames |
| The Private Car | `private-car` | mahogany `#3a2019`, cream `#f2e3c8` | gilt `#d8b25a`, claret `#5a1a1e` | Bodoni Moda | gilt-and-claret beading; a faint wood grain |
| The Surveyor's Plat | `blueprint` | cyanotype `#1d3e66`, chalk `#eef4fa` | chalk white, pencil yellow `#ffd166` for alerts | Old Standard TT | a faint drafting grid |
| The Foundry | `foundry` | pig iron `#27272b`, cream `#ede7dd` | furnace orange `#e2782f` | Old Standard TT | a riveted plate seam and furnace glow on the title |
| The Greenback | `greenback` | lathe paper `#eef1e3`, ink `#16261b` | banknote green `#2c6a45`, seal red `#a3282a` | Cinzel | a lathe-worked (guilloche) band under the top bar |
| The Broadside | `broadside` | buff stock `#f5e6bb`, woodtype black `#1b1612` | vermilion `#bd2a1c` | Old Standard TT | a poster's thick-and-thin rule; vermilion tape |
| The Ledger | `ledger` | folio `#f8f6ed`, iron-gall `#1c2436` | red ruling `#a52b2b`, binding navy `#26324a` | Bodoni Moda | blue ledger lines and a red double ruling |

Body text and all figures use **Source Serif 4** in every theme, with lining figures (and tabular figures in tables and the top bar) so money columns line up.

## Tokens

All colour lives in `src/ui/themes.css`; `src/ui/styles.css` only uses the tokens. Add a colour by adding a token to every theme, never a literal in a rule.

- Surfaces: `--paper`, `--paper-deep`, `--paper-row`, `--ground` (behind the title card)
- Text and lines: `--ink`, `--ink-soft`, `--rule`
- Action: `--accent`, `--on-accent`
- Meaning: `--up`, `--down`, `--alert`, `--progress`
- Chrome: `--bar-bg`, `--bar-fg` (window title bars), `--ticker-bg`, `--ticker-fg` (the tape; the player's own tape colours still override them), `--ornament`, `--engraving`
- Shadow colour: `--shade` as an `R G B` triple, used as `rgb(var(--shade) / 0.3)`
- Map: `--land`, `--water`, `--water-line`, `--shore`, plus the terrain fills
- Type: `--font-display`, `--font-body`, `--display-track`

**Printed matter is always paper.** In the dark themes (Counting-House, Private Car, Surveyor's Plat, Foundry), `.map-stage`, `.scenario-map` and `.title-plate` re-declare the paper tokens, so the map, its controls, portraits and the title picture never need a dark version.

## Type floor

No HTML text below 0.72rem (11.5px). Uppercase letter-spaced captions are the only small text. Map labels are SVG and scale with the map.

## Fonts

Self-hosted in `src/ui/fonts/` (latin subset, SIL OFL; see `LICENSE.md`), declared in `src/ui/fonts.css`. A browser downloads only the faces the active theme uses: about 100 KB for body text plus 25 to 75 KB for the display face.
