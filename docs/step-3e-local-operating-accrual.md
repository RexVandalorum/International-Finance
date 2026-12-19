# Step 3E — Daily operating accrual pilot

## Accounting boundary

The standard Trunk Line Wars campaign now accrues **local traffic receipts and the directly attributable working costs**, including the existing allocation of track wear to upkeep, on each completed Gregorian day. This is the first narrow operating slice in the Step 3E–3F architecture plan. Other campaigns and sandbox modes retain their original monthly mechanics.

The monthly-equivalent local rate shares the same town, mileage, growth, economic conditions, management, wages, plant, disruption, service, boost, cost, and difficulty formulas as the old route solver. The daily path evaluates only the local inputs, caches rates by network identity and the complete computed inputs, and performs no additional through-traffic routing or random draws. A command or dated event revises the future rate; past intervals are not recomputed. The monthly stage order, condition/plant aging, fixed upkeep, contract shipments, rebates, through traffic, leases, interest, dividends, construction, and solvency remain monthly.

The pure shadow accumulator records unrounded local receipts, direct running costs, wear and net for fully elapsed days. Tests compare the shadow with the legacy engine at frozen inputs before exercising posting. For unleased roads, cash is posted as the difference between successive cumulative rounded net balances (not individually rounded daily forecasts). Leased roads accrue in the ledger but their new leased intervals do not post cash before the monthly lease stage.

At the original operating stage, the settlement removes the old monthly local slice from gross, running costs and wear, inserts the accrued slice, rounds the final report once and posts only **monthly net less daily cash already posted**. The full route solver still provides the same nonlocal reports, top flows, density, through/handed statistics and rebate calculations. Actual period results remain available at the normal reporting date. A local-only month-to-date display in the road's finance tab distinguishes total local contribution from cash already posted.

## Compatibility and downstream rules

- Interest and the pre-operating renewal budget use treasury excluding the already-posted local slice, preserving their legacy settlement basis under frozen inputs. Creditor forecasts and settlement cash-flow history similarly avoid counting posted cash twice. Solvency decisions remain monthly.
- Mergers transfer the target's accrued balances together with its treasury; a spin-off starts earning on its own new track prospectively. No new line earns before opening.
- Midmonth lease creation or surrender keeps the original monthly lease transfer interpretation; no daily lease rental or prorated interest is introduced. The daily margin can change available corporate cash and thus the player's actions and subsequent policies/AI outcomes. It does not reproduce an identical full campaign trajectory.
- Save format v4 records period, elapsed day cursor, local totals and posted amounts; validation rejects incomplete/impossible ledgers. v0–v3 saves remain supported and their storage keys are retained. Pre-pilot midmonth saves settle the rest of that month under prior rules, then start accrual on the next clean opening. Older dates/events are not replayed.
- No cash posted for an unelapsed day, no second posting at close, no new monthly history row midmonth, no added RNG draws, and no daily through-route solver.

## Checks

Focused automated tests exercise a non-posting frozen-input comparison and an authoritative cash reconciliation for the standard network, whole-dollar rounding, immutable old snapshots, prospective wage/strike effects, lease deferral, merger transfer, creditor forecast, v3 and earlier migrations, save/load determinism, clean monthly boundaries and the continued legacy path. Timing instrumentation in the focused test measures ordinary and weekly tick latency (excludes monthly close; not a browser render benchmark).

The pilot deliberately does not yet convert through freight, passenger volumes, plant aging, contract costs/receipts, general fixed costs, interest or construction to daily accrual. Those domains need separate reconciliation before conversion.
