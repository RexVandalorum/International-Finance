# Balance bench

Roadmap step 9, Phase B. The bench plays whole games on every map with no one
at the controls but a simple stand-in player, and writes one report of how the
rivals, banks, economy and politics behaved. It changes no rules and adds
nothing to the game's state or saves. It only reads what the game keeps anyway.

## Running it

From the Actions tab, run **Balance bench** and pick a tier. Or put the
`balance` label on a pull request, and the quick tier runs on it with every
push. The report shows on the run's summary page and is kept as the
`balance-bench-report` artifact, with every game's JSON beside it.

Locally:

```sh
npm ci
node scripts/bench/run.mjs quick                 # every map, 2 seeds, passive, 20 years
node scripts/bench/run.mjs full --maps gateway-1847,indiana-1840
node scripts/bench/run.mjs quick --seeds 1-4 --styles passive,raider --years 10 --out bench-results
node scripts/bench/run.mjs quick --seeds 1 --styles builder@clerk,builder,builder@baron   # each difficulty
npx vite-node scripts/bench/report.ts bench-results     # report again from saved games
npx vite-node scripts/bench/game.ts trunk-lines-1865 3 raider out.json 5   # one game
```

A style may name a difficulty after an `@` (`builder@clerk`, `raider@baron`);
with none the stand-in plays as Executive. A game already played into the output folder is skipped, so a stopped run can
be picked up again; add `--again` to replay them. Each game is its own process
and takes up to about 1.5 GB on the largest maps, so the runner plays as many at
once as the machine's cores and memory allow (`--jobs N` to choose).

| Tier | Games | What for |
| --- | --- | --- |
| quick | 15 maps × seeds 1–2 × passive, first 20 years | After each balance change. About 30 minutes on four cores. On Actions about 20, since Gateway to Chicago, the slowest map, sets the pace. |
| full | 15 maps × seeds 1–8 × all three players, whole games | Before a release, or to settle a question. Several hours of CPU, spread over 45 Actions jobs. |

## The stand-in players

All three start as a plain newcomer on the default difficulty and look at the
game once a month (`scripts/bench/players.ts`).

- **passive** holds his money and does nothing. The rival, bank, economy and
  politics figures come from these games, so the player's own moves stay out
  of them.
- **builder** founds one road with 70% of his cash and as much again from the
  public, charters the best short line between two large towns that its
  treasury will pay for, and extends it a line at a time.
- **raider** buys toward 52% of the biggest road he can afford, takes the
  chair, and moves on to the next.

They are not meant to play well, only to show whether a plain way of playing
gets on, and how the rivals answer it.

## What it measures

Counted at each month's close against the last (`scripts/bench/game.ts`):
takeovers (a road's chair passing to a baron or the player, split into roads won by buying votes or at a meeting, roads passed to an heir, and leased lines that follow the road renting them), roads put back to
their boards, leases, receiverships, banking houses that shut and when, barons
ruined and when, and every Gazette item by kind and by picture.

Taken each January: the player's worth, cash and roads, each living baron's
cash and worth, roads in receivership, paying, leased and run by their boards,
dividend yield, rate level, track condition, the market, grain, coal and iron
against their ordinary price, backlash, road laws, trust suits, open and shut
banks, the month close and ordinary day in milliseconds, the save's size and
the memory in use.

## Files

- `scripts/bench/maps.ts` the maps and how each opens
- `scripts/bench/players.ts` the stand-in players
- `scripts/bench/game.ts` one game, measured, to JSON
- `scripts/bench/run.mjs` many games at once, then the report
- `scripts/bench/report.ts` the Markdown report and summary.json
- `scripts/bench/names.ts` barons' and houses' names for the report
- `.github/workflows/balance-bench.yml` the Actions job

## First run

The figures from the first quick run, on main before any balance change, are in
`docs/balance-bench-first-run.md`. Later runs compare against it.
