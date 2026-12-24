# Step 3J — Regression and performance release gate

Step 3J verifies the merged Step 3A–3I simulation foundation. It adds tests, reproducible measurements, and a manual release workflow; it deliberately does not change the documented economy, timing model, clock controls, artwork, or save schema.

## Release requirements

- `npm run typecheck`, `npm test` and `npm run build` pass on the candidate revision.
- The new `step3Regression.test.ts` matrix is included in normal Vitest: seven scenarios plus a random-history founding sandbox, exact state equality for four speed intents with scripted pause/resume, dated buy/sell/founding commands, save/reload, and a simulated delayed cloned close response. It verifies one complete Gregorian month with no skipped date, previously published close immutability, strict save roundtrip, finite balances, defined cash reconciliation, accrued intervals and construction constraints. It tests FIFO queued commands, replacement and route plan identity/invalidation separately.
- Existing suites remain the authority for leap years/30–31-day months/December, endgame/play-on, v0–v7 migration/rejection, event cancellation, margin and bank recovery, contractual billing, construction, disruption, stock controls and historical/political mechanics. The focused workflow reruns the core Step 3 suites; normal CI runs **all** suites.
- Run **Step 3J release gate** in Actions on the candidate, including the browser and engine jobs. The workflow automatically runs for the Step 3J branch; on future releases use workflow dispatch (after this workflow is merged). The browser checks actual Chromium clock, worker and on-page settlement, forced postMessage failure, paused load, close state against seeded Node references in all seven scenarios and a founding sandbox; exact Chromium pilot state equality across speeds and delivery modes, queue and game replacement with delayed worker delivery, and Step 3I alert/pause/import checks.
- Review the engine and browser artifacts before merging. Timing samples report p50/p95/max; the 187.5 ms nominal 4× interval is a target, **not** an environment-sensitive hard CPU threshold. No tick skipping or catch-up is permitted. Record genuine regressions and explicitly approve any performance exception; a passed functional job does not prove 4× will be met on every computer.

## Reproducing the measurements

From a clean checkout:

```sh
npm ci
npm test -- src/sim/rail/step3Regression.test.ts
mkdir -p playtest
npx vite-node scripts/step3j/benchmark.ts playtest/engine-metrics.json
npm run build
npx vite build --mode single --outDir dist-single
python scripts/step3j/inline.py dist-single 'playtest/The Iron Barons - Step 3J.html'
npx vite-node scripts/step3j/fixture.ts
npm install --no-save playwright
npx playwright install chromium
CHROME_BIN="$(node -e "console.log(require('playwright').chromium.executablePath())")" node scripts/step3j/pause-smoke.cjs
CHROME_BIN="$(node -e "console.log(require('playwright').chromium.executablePath())")" node scripts/step3j/browser.cjs
```

The engine runner measures seven opening-month workloads followed by four two-year soaks (two fixed seeds each for the historical pilot and random-history founding sandbox). Every close is JSON round-tripped through the real save format. It records counts, timing distribution, close time, peak save sizes, financial residual, final balances, road counts, event counts and sampled process heap. The small sandbox is not a substitute for the full historical network. These fixed-seed samples are regression probes, not statistically representative AI or economic forecasts.

Cross-runtime comparisons preserve state shape, strings, booleans, discrete integer pairs and array ordering exactly. The initial Chromium run revealed fractional roundoff in continuous values from the separate Node reference engine. Only finite numeric differences involving fractional values may differ, bounded by a relative tolerance of 1e-12 with a 1e-9 absolute floor and an absolute cap of 0.001; differences are recorded by count and maximum magnitude. Same-browser pilot speed/mode comparisons remain exact. Queue comparison uses the seeded reference and exact unchanged precommit state.

Browser measurements use the compiled game without production debug hooks. Playwright wraps the browser's timer, worker message and storage APIs and observes actual rendered dates and DOM mutations. Worker byte counts are approximate UTF-8 JSON serialization sizes, not exact structured-clone wire bytes; timing overhead of measuring messages is recorded. Worker round-trip includes transfer and settlement; callback synchronous time excludes async worker execution and some React rendering. Date-to-date interval includes intentional pacing, computation and rendering (manual pauses excluded except when they border the sample). DOM mutation callback batches are a proxy, not a React render count. Heap snapshots are sampled, not proof of a memory leak. Cache tests check reuse/invalidation in the engine; browser messages show whether a plan had to be transmitted, not every internal cache lookup. Queue tests enforce exact command/order behavior, not a UI queue-depth telemetry feature. No performance improvements are claimed without a matched before/after benchmark.

## Scope boundaries and follow-on

The daily operating, construction and strategic conversions are the established pilot (trunk-lines-1865, non-sandbox); other scenarios preserve their existing monthly/weekly mechanics. This gate verifies that boundary rather than silently broadening it. The multi-year soak observes the seeded behavior of the engine, but does not rebalance AI or historical frequencies. Full manual multi-year play in every scenario, broad device profiling and new economic/institutional changes belong in later roadmap work. Keep user approval required for merging to main.
