# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Strategy-game players who enjoy deep, historical economic simulations and play long sessions at a desktop with mouse and keyboard. They take the role of a 19th-century financier and railroad baron, read a great deal of period text (news, biographies, prospectuses), and act through dense tables, a map and modal decisions. (Inferred from the repository and the project brief; not yet confirmed in an interview.)

## Product Purpose

The Iron Barons (repository: International Finance) puts the player in the shoes of a 19th-century financier seeking the greatest fortune of the age: buying and building railroads, trading shares, bonds and commodities, fighting rivals in board rooms, legislatures and the press. Success is a convincing, readable period world in which a complex simulation stays legible.

## Positioning

A deterministic simulation grounded in real history: real barons, real railroads, real securities and period sources (see the project's Research folder). Each scenario is a real place and era: The Trunk Line Wars (New York to Chicago, 1865 to 1880) and The Railway Mania (Great Britain, 1844 to 1848), with The Pacific Railroad and The Grand Campaign in preparation.

## Operating Context

- PC first; the web build will be packaged with Tauri for Windows and Mac (Steam). A simplified mobile interface may come later on the same simulation core.
- Play happens on one screen: a top bar (date, cash, net worth, notoriety, clock), a ticker tape, drawers (Gazette, Railroads, Construction, Politics, Markets, Private life), a large map, and modal windows for reports, meetings and events.
- Keyboard shortcuts drive the drawers and clock; long sessions with the clock running.

## Capabilities and Constraints

- Stack: TypeScript, React 19, Vite, Vitest. No UI library. All styling in `src/ui/styles.css`.
- The simulation (`src/sim/`) is plain TypeScript with no UI code; the UI must not change game rules.
- Saves live in localStorage; UI changes must not break saved games.
- Period terminology is deliberate (call money, scrip, Consols, par, the tape, the Gazette). Currency is $ in the US scenario and £ in the British one.

## Brand Commitments

- Each scenario's masthead is a period newspaper name: "The Railroad Gazette" (US) and "The Railway Times" (Britain).
- Voice: plain, period-flavoured English prose; no modern jargon in player-facing text. Player text is catalogued in the project files (`text-catalogue/player-text-catalogue.md`).
- Original illustrations of real historical figures and locomotives drawn in code (`Portrait.tsx`, `TitleArt.tsx`), and painted scenes for events and spending (`src/assets`).

## Evidence on Hand

- Research library of period finance and railroad histories in the project files (`Research/`).
- No testimonials, reviews or sales claims exist; do not invent them.

## Product Principles

1. History first: the period is the product, so every surface should feel like a document of its time.
2. Legibility over decoration: the simulation is deep, so numbers, states and consequences must read at a glance.
3. The player is a financier: money, risk and control are always in view.
4. One world, many scenarios: the frame stays the same while each country and era speaks in its own voice.
