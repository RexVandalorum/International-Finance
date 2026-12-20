# Step 3H — Monthly close and UI consumers

## Scope

The normal daily scheduler now records a completed month after the last interval and the existing monthly stage registry have run. The existing order, monthly coupons, rentals, solvency, historical events, and six-month dividend/account cycle are retained. No new economic simulation or extra cash posting is added. This close applies to all normal calendar-driven scenarios; the earlier daily operating/construction/strategic pilots remain scoped as documented in Steps 3E–3G. Low-level legacy `endTurn` and sandbox prehistory calls made before the final day do not create a fictitious daily close.

- The most recent close records its year/month and actual calendar length. It preserves the player's opening cash if recorded, actual cash-book categories, closing cash, and any unitemized difference; missing opening values are explicitly unknown. This is a reconciliation of the existing player cash book, not a full double-entry company ledger.
- Capture operating-stage result, local operating cash posted during the month, and the residual posted at settlement for each operating company. Confirm the actual treasury delta equals the residual to within half a cent; preserve the final published result after monthly adjustments when the company survives. Daily cash construction is reported separately, net of opening aid. Lease transfers, repayments, financing, and other monthly treasury changes remain outside this operating-only check. Old rounding in published revenue components remains unchanged.
- Freeze monthly, quarterly and yearly report views at the completed close (at most three latest snapshots, not an accumulating history). Current-month purchases, cash, share quotes and construction changes cannot rewrite these reports. Period operating results are selected by date. Booked household/related financing cash is distinct from closing monthly expenditure rates. The personal account values railroad shares on the same marked-price basis as net worth and includes player scheme stakes. Holdings are still shown at quoted prices.
- The live Gazette is grouped by arrival. Report news is grouped by actual occurrence when the notice is available, so a last-day event delivered on day one belongs to the preceding report. No duplicate persisted news record; historical undated notices use their original arrival period. Final-day notices remain available after Play On. Road logs do not reveal future legacy arrivals.
- Finance shows local receipts/costs to date and the most recent reconciled operating result separately. Traffic figures are labeled completed-month observations and current-capacity estimates; no claim of live daily through tonnage is made. Map construction and upgrades use paid budget fraction only, not interpolated elapsed-time progress.

## Compatibility

Save v7 stores the close and frozen reports, validating dates, cash arithmetic, operating reconciliation and report fields. Older versions migrate without backfilling absent historical close records. The v6 browser keys are retained as fallbacks, never overwritten. Until the next actual close an older save uses a clearly labeled live account with historical results; it cannot reconstruct exact past balance snapshots. Latest close snapshots add bounded report payload to saves. Existing browser storage quota handling and download/backup remain.

## Verification

The targeted suite exercises opening/cash posting, immutable reports, occurrence versus arrival, terminal continuation, v6 migration, malformed closes and marked net worth. Official typecheck/build, focused Vitest, complete official regression, and compiled-browser smoke checks are required prior to merge.
