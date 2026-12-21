import type { SettlementActivity } from '../../sim/rail/scheduler';
import './settlementFeedback.css';

/** A nonblocking, honest status: no percentage is invented for a worker
 * with no stage-level progress, and the committed date remains the date. */
export function SettlementFeedback({ activity, error }: { activity: SettlementActivity | null; error?: string }) {
  const queued = activity?.queued ?? 0;
  const detail = activity?.phase === 'local' ? 'Closing books locally' : 'Closing monthly books';
  return (
    <>
      <div className="settlement-feedback" role="status" aria-live="polite" aria-atomic="true">
        {activity && <span className="settlement-working" title="The date stays here until the month closes. Orders submitted now are checked in order on the new date. Pause stops the next day; it does not cancel this close.">
          <span className="settlement-dot" aria-hidden="true" />{detail}{queued > 0 && <> · {queued} queued</>}
        </span>}
      </div>
      {error && <div className="settlement-error" role="alert" title={error}>Day not settled. Resume to retry.<span className="sr-only"> Last committed date is safe.</span></div>}
    </>
  );
}
