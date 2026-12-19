# Step 3F — Daily cash-funded construction pilot

## Pilot and accounting contract

- Baseline: merged Step 3E, commit `8c4e165f6b18912ccf8bc8f4864c8615e9ee243a`.
- Scope: the standard Trunk Line Wars scenario, ordinary new track, cash-only payment, no shared terminal or insider contracting. All other scenarios, sandbox, charters, upgrades, mixed/stock/bond payments, stations, bridges and other works retain the established monthly settlement.
- Each completed calendar day posts the eligible project's daily fraction of the established monthly bill, based on the actual number of days in that month. Whole dollars are paid and fractional work carries forward; any last payment is capped by the remaining budget. Existing cost-overrun rules apply once per month using the construction-specific deterministic random stream.
- Held and receiver-controlled projects do not accrue work. Contractor credit is tested against the smaller daily bill, so a road might now make incremental progress when it could not afford a full monthly payment. Stalled days do not generate a retroactive bill. Resumption and opening generate one notice, rather than daily repeated alerts.
- The treasury and invested capital change when work is paid. The period ledger tracks actual net treasury changes, including any municipal aid at opening. The accounting snapshots and monthly interest calculations remove posted construction and local operations from their historical comparison basis; merged roads inherit the corresponding construction basis. At the monthly close, daily eligible construction is not charged again.
- A completed line opens after the elapsed day's local traffic has already settled. Its dated opening news arrives the next visible morning; local rates can use the new track on later days only. Monthly through/contract routing, fixed upkeep and full-period routed traffic for new segments start next month rather than charging or crediting a full month retrospectively. This is intentionally not an intramonth through-freight or paper-financing model.
- The construction desk indicates daily versus monthly payment; the live map shows actual paid progress, not the previous estimated halfway-through-month increment.

## Save compatibility

Save envelope v5 persists the construction ledger, fractional carry, period review, and real opening dates. Importing a v4 save retains its exact calendar, existing local accrual and balances; if a month has already started, the construction pilot waits for the next month. Older imports keep their existing migration protections. Autosave, backups, slots and recovery use versioned v5 keys while retaining legacy entries.

## Validation

Nine new targeted tests cover frozen-input whole-dollar reconciliation (exact $310,001, zero difference), held and resumed projects, final-day settlement, credit/stall rules, opening chronology and later local earnings, non-pilot/paper paths, overrun frequency, v4/v5 migration and ledger integrity, and merger accounting. Sixty existing tests in the selected local regression set cover construction, local accrual, scheduler, chronology, receiverships, leases, stabilization and browser save storage. All 69 passed using Node's experimental TypeScript execution with a local Vitest assertion adapter. The active-construction tick sample (excluding close) was about 3 ms median and 6 ms p95 in the standalone local run; this is not a browser benchmark.

Official TypeScript/Vite build, full Vitest suite and compiled-browser validation must still pass before merge. The separate playtest workflow is prepared to produce a single-file HTML and run the focused browser smoke checks.
