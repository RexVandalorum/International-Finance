# Step 4D: multi-year campaign regression and initial performance guardrails

## Scope

Exercise each of the seven historical scenarios for at least 24 months, including a 60-month Trunk Line Wars campaign to reach Black Friday in September 1869. Also exercise a 36-month zero-road sandbox with player founding and chartering funded by legal capital, and a 24-month random-road sandbox with eight rivals. All run the real daily scheduler with rotating one-share purchases/sales, exact monthly and mid-month save validations, every-sixth-close delayed FIFO commands, Gregorian dates, daily ledgers, and financial and month-close reconciliation. Check construction and actual dated historical news. These are deterministic scripted campaigns, not exhaustive player strategies.

A campaign run reloads its current-format save each month and every quarter on day 15; a separate uninterrupted run validates the same saves without replacing the live state. All persisted fields must match exactly at every monthly checkpoint. Fresh Node processes prevent warm caches from one workload leaking into another.

## Defect exposed by the soak

Step 4C's stock-dividend and fractional board-split paths multiply the recorded basis share count by a fractional ratio while actual holdings are rounded to whole certificates. This makes the v7 save validator reject live state. The fix rounds cost-basis counts in the same direction as holdings. Forward splits preserve the known total cost; reverse splits remove the fraction of known cost attributable to cashed-out fractional shares. Do not invent price history for unknown legacy holdings. Do not weaken save validation or change the save version, actual share allocation, cash payouts, quoted prices, or order and short rescaling. Tests cover repeated scrip, forward split, reverse split, partial historical basis and malformed input.

## Reference methodology

Pin the actual reviewed Step 4C merge, 46b9992a5e9a845484362d5f225b25d7b8913420. First run it unmodified. Its last *validated* checkpoint prefix must match the candidate exactly; any failure other than the documented share-basis validator failure is an error. Gateway and Trunk Line Wars must reproduce that defect. Never waive an invalid save in the candidate.

For full-horizon comparison and performance measurement, apply the separately reviewable reference-share-basis.patch to a **throwaway reference checkout**, not main. This contains only the production fix. We label this the corrected reference, not unmodified 4C. Compare it with candidate using the same reload policy, alternating run order by workload. Compare candidate reload to candidate uninterrupted. Keep raw evidence of the original failure. The patch is intentionally pinned; future gameplay changes require review of any expected state differences or an explicit new reference, not casually weakening the comparator.

## Performance budgets

Initial generous guardrails on matched GitHub Node 22 runs. For each metric, the maximum is the larger of the corrected-reference value times the factor and the corrected-reference value plus the allowance. This avoids declaring a regression when tiny values or occasional GC stalls vary. Timings are p95 per campaign, not frame times. Each workload has one pair; these are regression tripwires, not a claim of statistically significant speed improvement.

- Ordinary day p95: 2× or +10 ms.
- Month close p95: 2× or +150 ms.
- Save encode + decode p95: 2× or +30 ms.
- Peak retained JavaScript heap sampled after explicit GC every six months: 1.5× or +64 MiB, also below 512 MiB.
- Peak sampled retained ArrayBuffers: 1.5× or +32 MiB. RSS is recorded, not gated.
- Current flow-plan cache never exceeds 8; direct route-tree cache per live network never exceeds 32.
- Save lengths warn above 2 million characters and fail above 4 million (conservative autosave-size tripwire, **not** a universal localStorage quota guarantee). Save byte length must match within replays.
- Real Chromium two-month 4× fixture: ordinary rendered-day interval p95 ≤ 375 ms (2× nominal interval), synchronous clock callback p95 ≤ 35 ms, either monthly worker round trip ≤ 5 s, autosave write p95 ≤ 20 ms, autosave size ≤ 4 MB. These generous bounds recognize shared CI scheduling.
- The normal uninstrumented browser release suite also loads a real five-year campaign, reloads autosave, and actually settles the next month through the game's UI. Cross-runtime float comparisons use the existing bounded relative/absolute roundoff tolerance; discrete values and keys must match.

The current workload matrix and budgets are proposed starting guardrails for review. They do not guarantee all machines, settings, paths, or arbitrarily long games. Measurements do not enter production game state. No runtime telemetry or performance-based gameplay shortcuts.

Run the workflow on relevant pull requests or by dispatch. Keep the normal full repository CI required independently. Artifacts preserve samples, checkpoint hashes, logs, and the verified standalone browser build.
