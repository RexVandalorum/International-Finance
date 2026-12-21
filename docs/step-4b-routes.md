# Step 4B — Route search lifetime and cache identity

Baseline: merged Step 4A (`f345f5843e6863e10c83403ef0fff3f373441a32`). This step preserves railroad routing costs, search/tie-breaking order, interchange and gauge penalties, freight weights and allocation, monthly settlement, saves and artwork. It fixes incorrect cache hits when different track geometry or sandbox layouts share ids.

## Implementation

- A traffic plan searches all destinations for one origin, across freight types. It now owns a private origin-scoped route-tree memo. Once that origin finishes, the temporary search trees are collectible; only finished routes and flows are placed in the reusable route book. The same shortest-path search, exclusion rules and iteration order are used.
- Ordinary `findRoute` calls use a network-local 32-tree LRU for recent origins/exclusion combinations. This is a **count** bound, not a byte bound; the eight-world/flow-plan caches remain unchanged. Route reconstruction walks predecessors in reverse and reverses once, preserving path order, rather than shifting the growing array each time. A scope does not evict the ambient working set.
- Route keys include built-segment miles, ordered junction endpoints/along miles, the layouts of sandbox-generated roads (ids are reused across seeds), the geometry of founded roads with track, and promoted-town demand/identity. Track prefix comparisons check those route-relevant values; snapshot the previous built inputs instead of retaining a mutable state's identity. Gauge, interchange, spinoff cuts and mergers continue to invalidate plans. Cosmetic renaming continues to reuse finished routes. The older incremental route-book policy remains otherwise unchanged.
- Cache counts are available for diagnostics without exposing mutable internals or writing into game state. The extra keys are runtime/worker protocol data only, not save data.

## Validation and tradeoffs

`Step 4B route planning` runs the Step 4A three-pair monthly-state profile against the merged baseline. A separate paired cold-plan measurement runs all seven historical maps in separate fresh Node processes (three paired trials for each primary workload, one for the other four), with two forced GCs before and after keeping both network and complete plan live. It asserts exact full route-book, flow, and representative direct-query hashes and the planner/ambient cache bounds. It measures retained heap and array-buffer deltas, not total browser memory or a leak proof. Mixed first direct lookups can be slower because the planner no longer leaves every search tree warm; a recent eight-origin workload is also measured on both revisions. World input tests cover tie ordering, alternative roads, junction mileage, gauge, interchanges, cuts, mergers, sandbox identity, name-only reuse, prefix mutation, and eviction/reconstruction. The regular browser release gate compiles the full game and exercises all seven maps plus sandbox and worker/fallback, pacing and save/reload. No timing thresholds are enforced on noisy shared CI.

```sh
node --expose-gc node_modules/vite-node/vite-node.mjs scripts/step4/routes.ts routes.json trunk-lines-1865
npx --no-install vite-node scripts/step4/profile.ts profile.json 1
```

4C will address matched UI responsiveness and settlement feedback. 4D will complete multi-year performance/regression. Main is not modified by this development branch.
