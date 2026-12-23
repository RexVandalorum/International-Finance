import type { SettlementActivity } from '../../sim/rail/scheduler';
import './settlementFeedback.css';

/** A nonblocking, honest status: no percentage is invented for a worker
 * with no stage-level progress, and the committed date remains the date. */
export function SettlementFeedback({ activity, error, detail, notice, onDismiss }: { activity: SettlementActivity | null; error?: string; detail?: string; notice?: string; onDismiss?: () => void }) {
  const queued = activity?.queued ?? 0;
  const working = activity?.phase === 'local' ? 'Closing the books on this page' : 'Closing the books';
  return (
    <>
      <div className="settlement-feedback" role="status" aria-live="polite" aria-atomic="true">
        {activity && <span className="settlement-working" title="The date stays here until the month closes. Orders you give now are carried out when the new month opens.">
          <span className="settlement-dot" aria-hidden="true" />{working}{queued > 0 && <> · {queued} queued</>}
        </span>}
      </div>
      {error && <div className="settlement-error" role="alert">{error}{detail && <> <button className="link small" data-tip="Copy what went wrong, to paste into a bug report"
        onClick={() => { void navigator.clipboard?.writeText(detail).catch(() => {}); }}>Copy Details</button></>}</div>}
      {notice && !error && <div className="settlement-error" role="alert">{notice} <button className="link small" onClick={onDismiss}>Dismiss</button></div>}
    </>
  );
}
