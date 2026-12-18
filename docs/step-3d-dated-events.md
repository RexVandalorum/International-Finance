# Step 3D — Dated events and risk notices

## Pilot and scope
- Live calendar: public news is created and dated in the same transaction as its state change. Each new notice has a stable ID, occurrence date and arrival date. Close-stage reports are issued at the next opening (or the final day for a terminal campaign); opening-stage reports are issued on day one.
- Trunk Line Wars, standard campaign: Black Friday's existing historical mutation and gold quotation shock occur on September 24, 1869, the date already specified in the game's exchange text. Standing orders are evaluated after the quotation changes. The two ledgers prevent replay at settlement or on reload. The existing percentage changes are retained, but moving them earlier changes the subsequent trajectory.
- Wage strikes: assess the existing monthly chance once on the 15th, using an independent deterministic per-road draw; retain the existing duration formula. An active strike counts the current close as its first impaired monthly interval and ends at a subsequent close. Wreck-related walkouts and other accidents remain monthly. A road acquired after the 15th is reviewed next month. No daily operating accrual is introduced here.
- Construction completions, merger/board/charter decisions, legal deadlines and other settlement risks keep the original month-close rule order. They are visible on the opening date rather than on fabricated later days. Existing eligibility, expiry and response-window rules are unchanged; offers without a specific matching story are visible on day one. Gazette, illustrated event and agent preferences are still honored.
- Authorized private forecasts remain tips, explicitly marked as unconfirmed intelligence; dates describe the report rather than a future event. The public does not receive the pilot's historical notices until their mutations occur.
- Other scenarios, sandbox variants and month-only historical events retain their monthly mechanics. This is deliberately not a general historical-date conversion or an overhaul of operating accrual, construction progress, freight, or rival AI (later roadmap steps).

## Compatibility
Save format 3 retains v0/v1 recovery and v2's exact date. A pre-3D save settles its current legacy month once, then uses dated events. Existing news stays intact; browser v2 keys and previous saves are not overwritten. New chronology is validated for impossible dates, duplicate IDs and future reports. The legacy low-level monthly API retains compatibility for simulation tests and prehistory generation.

## Verification
The focused tests cover occurrence/arrival alignment, construction completion, a v2 mid-month migration, reload and ledger deduplication, external event command rejection, and a 4,096-seed comparison of the original and dated wage-strike chance. The seed comparison assesses the same fixed risk snapshot, not full campaign economic equivalence.
