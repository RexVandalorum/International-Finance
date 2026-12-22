# Step 4D: multi-year campaign regression and initial performance guardrails

## Scope

Exercise each of the seven historical scenarios for at least 24 months, including a 60-month Trunk Line Wars campaign to reach Black Friday in September 1869. Also exercise a 36-month zero-road sandbox with player founding and chartering funded by legal capital, and a 24-month random-road sandbox with eight rivals. All run the real daily scheduler with rotating one-share purchases/sales, exact monthly and mid-month save validations, every-sixth-close delayed FIFO commands, Gregorian dates, daily ledgers, and financial and month-close reconciliation. Check construction and actual dated historical news. These are deterministic scripted campaigns, not exhaustive player strategies.

A campaign run reloads its current-format save each month and every quarter on day 15; a separate uninterrupted run validates the same saves without replacing the live state. All persisted fields must match exactly at every monthly checkpoint. Fresh Node processes prevent warm caches from one workload leaking into another.

## Defect exposed by the soak

Step 4C's stock-dividend and fractional board-split paths multiply the recorded basis share count by a fractional ratio while actual holdings are rounded to whole certificates. This makes the v7 save validator reject live state. The fix rounds cost-basis counts in the same direction as holdings. Forward splits preserve the known total cost; reverse splits remove the fraction of known cost attributable to cashed-out fractional shares. Do not invent price history for unknown legacy holdings. Do not weaken save validation or change the save version, actual share allocation, cash payouts, quoted prices, or order and short rescaling. Tests cover repeated scrip, forward split, reverse split, partial historical basis and malformed input.

## Method

Each campaign is played twice on the branch being checked, once saving and reloading along the way and once straight through. Every monthly state, order and save size must match exactly, and every day passes the financial, date and ledger checks in `soak.ts`.

Until December 22, 2026 the runs also had to equal a frozen Step 4C commit exactly. That comparison was removed when every scenario moved to daily time, because any intended change to the simulation fails it. `reference-share-basis.patch` belonged to it and is no longer used.

## Performance budgets

Generous fixed limits on GitHub's Node 22 runners, at least twice what a five-year campaign measured when they were set. Timings are p95 per campaign, not frame times.

- Ordinary day p95 at most 150 ms.
- Month close p95 at most 1,200 ms.
- Save encode + decode p95 at most 250 ms.
- Peak retained JavaScript heap, sampled after explicit GC every six months, at most 512 MiB.
- Peak retained ArrayBuffers at most 64 MiB. RSS is recorded, not gated.
- Current flow-plan cache never exceeds 8; direct route-tree cache per live network never exceeds 32.
- Save lengths warn above 2 million characters and fail above 4 million (conservative autosave-size tripwire, **not** a universal localStorage quota guarantee). Save byte length must match within replays.
- Real Chromium two-month 4× fixture: ordinary rendered-day interval p95 ≤ 375 ms (2× nominal interval), synchronous clock callback p95 ≤ 35 ms, either monthly worker round trip ≤ 5 s, autosave write p95 ≤ 20 ms, autosave size ≤ 4 MB. These generous bounds recognize shared CI scheduling.
- The normal uninstrumented browser release suite also loads a real five-year campaign, reloads autosave, and actually settles the next month through the game's UI. Cross-runtime float comparisons use the existing bounded relative/absolute roundoff tolerance; discrete values and keys must match.

The current workload matrix and budgets are proposed starting guardrails for review. They do not guarantee all machines, settings, paths, or arbitrarily long games. Measurements do not enter production game state. No runtime telemetry or performance-based gameplay shortcuts.

Run the workflow on relevant pull requests or by dispatch. Keep the normal full repository CI required independently. Artifacts preserve samples, checkpoint hashes, logs, and the verified standalone browser build.
