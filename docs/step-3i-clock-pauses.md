# Step 3I — Controls and meaningful pauses

## Scope

The simulation continues to own the committed date. The player retains pause, ½×, 1×, 2× and 4×, including Space and arrow keys. No skip or jump-to-date control has been added. No economic calculations, scheduler sequence, random draws, event occurrence dates or save schema have changed.

## Clock policy

One client-side pause gate reconciles all pending reasons before the next timer. It prioritizes title/end screens, auxiliary dialogs, mandatory banker and household decisions, reports, illustrated events, agent letters, staffing, annual meetings, requests/offers/claims, receivership and wage warnings, Gazette preferences, and the expanded share list. At most one of these interruptions is presented at once. The clock indicates its current reason; normal speed buttons and their shortcuts cannot bypass a hard stop. Report drawers and Gazette stops can be acknowledged by selecting a speed.

The first forced stop retains the running speed as a suggestion. Explicitly resuming from a notice cannot advance the date while another reason remains. The next notice is shown instead. Carry on paused cancels that suggestion; resolving a mandatory decision without an explicit resume leaves the clock paused. The share-list cover resumes on closing only when it alone stopped a running clock and the player has not opted to stay paused. Opening event preferences, biographies, or the shortcut list now holds the clock while reviewing them.

## Arrival and deferral

New notices use their recorded full arrival date, not a fabricated day or the occurrence date. Legacy notices retain their prior recorded/fallback schedules. A single cursor based on stable IDs categorizes new arrivals into picture, agent, or Gazette (in that order, never more than one for the same notice). Notices arriving simultaneously are retained even if another interruption already stopped the clock. Gazette-specific stops aggregate on that date. Optional preferences are respected; old arrived news is not replayed on load. Separate, still-open decisions are reevaluated after reload, including annual meetings, once their notices have arrived.

“Later” for works, bridges, merger offers and claims now defers the particular request for the month rather than also suppressing other requests. Wage/household warning and receivership rules retain their existing monthly/road-specific behavior. Pause intent and acknowledgement cursors remain UI-session state; unresolved decisions may be presented again on reload. Existing version-7 saves remain supported.

## Verification gates

- Pure pause-gate and arrival-cursor tests, original arrival and clock tests.
- Scheduler, chronology, close-accounting, save, and stabilization regressions.
- A compiled standalone browser playtest: exact-day Black Friday, simultaneous picture/agent/Gazette notices, disabled hard-stop speed controls, keyboard bypass resistance, explicit acknowledgement, paused reload, optional preferences, report stops, and unchanged speed ladder.
- Full repository CI; no merge to main without owner approval.
