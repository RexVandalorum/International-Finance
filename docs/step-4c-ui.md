# Step 4C — Interface responsiveness and settlement feedback

The primary desk map now compares only its actual displayed inputs: network, selection, highlighted route, layers, road filter, control, growth, projects and construction pick. Density is compared when the traffic presentation displays it. The map retains its internal pan and zoom state and its own palette subscription. Financial updates alone do not invalidate the map. Other map instances are unchanged.

The single-writer session publishes transient settlement phase and queued player-order count, neither of which is persisted. The desk displays a live status while monthly books are closing. Orders remain subject to FIFO revalidation after settlement; status does not imply that a queued order has succeeded. Pause controls the next day, not the in-flight close. Local fallback yields briefly (32 ms) so the status can paint, then uses the same pure day transition. A settlement failure pauses the clock and leaves the prior date intact, revalidates queued orders on that date, and allows retry. Replacing a game invalidates old progress and worker results. No save schema or economic rules change.

## Verification

- Map comparison and session status unit tests.
- Existing multi-scenario browser release gates, with assertions for local fallback, queued-order count, pause while settling, and replacement cleanup.
- Three alternating baseline/candidate trials using the same browser, fixture and viewport (two monthly closes at 4×). Build-only probes count primary map and app renders; exact final Chromium state and semantic map content must match. The instrumented pages are not release artifacts. Timing, layout, mutation and long-task measurements are informational; no machine-independent frame rate is promised.
- Retain normal full repository regression before merge.
