# Step 3B/3C: simulation calendar and scheduler

The calendar is part of the authoritative game state. Year and month retain their
existing fields; clock.day is the currently open day, clock.phase distinguishes
a committed open interval from a terminal completed month, and clock.sequence
orders committed day transitions and successful actions. There is no partial
tick in a saved snapshot. The remaining 89-stage settlement is unchanged.

## Calendar convention

- On advancing, finish the current day and open the following date.
- On opening days 8, 15 and 22, execute the weekly exchange and its standing
  orders before player commands on the new date.
- The final day runs the existing month close exactly once. Its residual exchange
  calculation sees the already-completed weeks. End-of-campaign close leaves
  a terminal phase; Play On opens the next month.
- With no weekly due event, a day advance shares unchanged financial data
  rather than copying the whole game. Only the final day uses the worker.
- The lower-level endTurn remains for prehistory and legacy tests; it is not a
  player command. The scheduler rejects external endTurn and exchangeWeek.
- Wall-clock speed affects only request pacing. Pause stops new ticks, and
  a started month close may finish. Hidden tabs do not accumulate ticks.

## Saves and compatibility

Version 2 records the current date/phase/sequence and validates them against
the exchange's completed-week cursor. The v1 and raw v0 formats had no exact
day: their first recoverable day is 1, 8, 15 or 22 according to the stored cursor.
The game discloses this approximation until the next clean month. Already
completed exchange weeks are not repeated. The first recovered month retains
the original monthly operating and construction rules, as do new games
until the later accrual milestones. Raw v0 retains the founder-basis repair.

Browser storage uses separate v2 keys and falls back to v1 and v0; preexisting
values are preserved. The UI starts paused on load. Named and exported saves
use the exact latest committed snapshot; a save during an in-flight close
must wait. Clock-only autosaves are throttled and flushed on pause/hide/unload;
transactions, weekly events and closes are saved immediately.

## Ordering and recovery

SimulationSession owns the single committed state. User commands are performed
on it synchronously when idle or copied into a FIFO queue during a worker close.
After success, commands are revalidated against the new date; rejected queued
commands receive an explicit notice. Duplicate or superseded callbacks are
ignored. Loading or replacing a game intentionally discards its old pending
commands and reports that count. Pending commands are not part of a committed
save; a browser unload with commands pending requests confirmation. Worker
errors/timeouts run the same pure day scheduler on-page. If that also fails,
the date stays committed, the user is notified, and queued actions are
revalidated at the unchanged date.

## Scope

The existing auto-pause reasons and institutional windows are retained.
This is the scheduling foundation, not a conversion to daily economics:
monthly operations, construction, AI, and pseudo-dated monthly news remain
for 3D–3I. No skip button, train dispatch mechanics, or new economic rates.
