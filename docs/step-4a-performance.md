# Step 4A — Measure and optimize the operations hot path

Step 4 begins with a measured, behavior-preserving change. Base: main at `f9300eb9d45607b552c1da4cbfabc08ed3c95f3e` (including merged Step 3J and G5D artwork). No economic formulas, settlement stage order, clock pacing, save schema, game art, or player decisions are changed.

## Baseline findings

The existing monthly-stage watch was wired into a reproducible benchmark for small Indiana (7 opening roads), the large historical pilot (47 opening roads), and the South (57 opening roads). Each trial advances real calendar days, settles 6/12/6 months respectively, round-trips the actual save, records full state SHA-256 at every month close, and measures opening, tick, settlement, individual stages, save roundtrip, save size and sampled heap. Three repeats give 72 matching close hashes. The local baseline (Node 24, Linux) found the operations stage represented about 84–90% of the historical-pilot close computation in three repeat runs. CPU sampling identified `carry` and `operateMonth` as the largest individual sampled JavaScript functions, ahead of route-tree work and cloning.

## Changes

- Report ranking: the previous stable sort copied and ordered every carried-flow row before taking six. The bounded selection retains at most six candidates in adjusted-revenue order, preserving the original encounter order for ties, exclusion of zero physical volume, all revenue modifiers, and the exact reported values. Its work is linear in the number of rows, with constant-sized output.
- Settlement-local road lookups: resolve each active railroad's current financial/operating factors and accumulation containers once in the call. No cache of changing rates, costs, disruption or service survives the settlement. Reuse a carried-flow row instead of writing the same Map entry after every leg. Retain original route and arithmetic order, including connecting-road and rebate accounting.
- Reject a speculative per-settlement route-geometry cache: local measurements did not justify keeping it. Existing world, route and flow caches are unchanged. The new top-flow ranking is tested against the prior stable formula including ties, zero-volume records and varying modifiers.

## Reproduce

The `Step 4A performance` GitHub workflow benchmarks base and candidate on a single runner, alternating order through three fresh process pairs. It fails if any full monthly state hash differs. It includes seven alternating direct comparisons of bounded versus former flow selection at each of 100, 1,000 and 10,000 synthetic rows, all with equal outputs. No environment-sensitive timing threshold is used as a functional test. The browser job reruns targeted actual Vitest tests, compiles the current game (including G5D graphics), and reruns the unchanged Step 3J real-Chromium regression. Browser artifacts contain actual p50/p95 rendered day intervals, clock callback timing, approximate worker transfer bytes, autosave, heap and layout/mutation proxies.

Manual profiling commands from a dependency-installed checkout:

```sh
npx --no-install vite-node scripts/step4/profile.ts playtest/profile.json 3
npx --no-install vite-node scripts/step4/selection.ts playtest/selection.json
```

For reference comparison, copy the same profile script into the reference checkout and use matching Node, workload, repetition/order and machine. Run `python scripts/step4/compare.py output.json before.json after.json` (comma-separated paths are supported). Inspect distributions and representative stage totals, not just a single wall-time result. Sampled heap is not retained-memory analysis; browser mutation batches and CDP layout counts are not exact React render counts. Timing and data are not included in saves.

## Next Step 4 work

4A is the measurement and first targeted operations optimization. Subsequent work should investigate cold route-tree/pathfinding memory and cache invalidation (4B), matched UI profiling and stable selectors/progress/error presentation (4C), and final multi-year/browser regression with reviewed performance budgets (4D). The Step 3J 187.5 ms nominal 4× budget remains a target, not a guarantee; no date skipping or economic simplification is permitted. Do not claim a whole-game improvement if matched stage and rendered-date measurements are mixed. Preserve main until owner approval.
