/** Client-only clock policy. No simulation state or random draws are changed. */
export type Speed = 0 | 0.5 | 1 | 2 | 4;
export const SPEEDS: Speed[] = [0.5, 1, 2, 4];

/** One frontmost interruption. The others stay pending until it is dealt with. */
export const PAUSE_PRIORITY = [
  'setup', 'ending', 'picture-settings', 'biographies', 'shortcuts', 'banker', 'shortfall', 'report-window', 'report',
  'picture', 'agent', 'staffing', 'meeting', 'works', 'bridge', 'freight', 'offer',
  'claim', 'receiver', 'wages', 'gazette', 'share-cover',
] as const;
export type PauseReason = typeof PAUSE_PRIORITY[number];

export const PAUSE_LABEL: Record<PauseReason, string> = {
  setup: 'Game menu', ending: 'End of game', 'picture-settings': 'Event preferences', biographies: 'Biographies', shortcuts: 'Keyboard shortcuts', banker: 'Banker requires payment',
  shortfall: 'Household bills', 'report-window': 'Report', report: 'Report',
  picture: 'Event notice', agent: 'Agent report', staffing: 'New officers', meeting: 'Board meeting',
  works: 'Works request', bridge: 'Bridge request', freight: 'Freight terms', offer: 'Merger offer', claim: 'Claim',
  receiver: 'Receivership warning', wages: 'Wage warning', gazette: 'Gazette news',
  'share-cover': 'Expanded share list',
};

export function orderedReasons(reasons: readonly PauseReason[]): PauseReason[] {
  return PAUSE_PRIORITY.filter(r => reasons.includes(r));
}

/** These two acknowledgements can be made using normal clock controls. */
export const softPause = (reason: PauseReason | undefined) => reason === 'report' || reason === 'gazette';

/**
 * The only owner of pacing intent. A forced stop never counts as a user's
 * choice to stay paused. A request to resume after dismissing a notice is
 * evaluated against the complete set of remaining interruptions, not against
 * the queue that happened to own the last modal.
 */
export class PauseGate {
  speed: Speed = 0;
  lastSpeed: Speed = 1;
  resumeSpeed: Speed = 0;
  reasons: PauseReason[] = [];
  private pending: Speed = 0;
  private coverAuto = false;

  get primary(): PauseReason | undefined { return this.reasons[0]; }
  get canTick(): boolean { return this.speed !== 0 && !this.reasons.length; }

  private start(speed: Speed) {
    this.speed = speed;
    if (speed) this.lastSpeed = speed;
    this.resumeSpeed = 0;
  }

  /** Explicit pause (including Escape / carry on paused) cancels automatic resume. */
  pause() {
    this.speed = 0;
    this.resumeSpeed = 0;
    this.pending = 0;
    this.coverAuto = false;
  }

  /** User presses a speed or the hotkey. Hard stops cannot be bypassed. */
  play(speed: Speed): PauseReason | undefined {
    if (!speed) { this.pause(); return; }
    if (!this.primary) { this.start(speed); return; }
    if (softPause(this.primary)) {
      this.resumeAfter(speed);
      return this.primary;
    }
  }

  /** A modal's explicit resume action: wait for the next committed UI view. */
  resumeAfter(speed: Speed) {
    this.pending = speed;
    this.coverAuto = false;
  }

  /** Reconcile all current reasons at the same render boundary. */
  sync(reasons: readonly PauseReason[]) {
    const previous = this.reasons;
    this.reasons = orderedReasons(reasons);
    if (this.reasons.length) {
      if (this.speed) {
        this.resumeSpeed = this.speed;
        this.coverAuto = this.reasons.length === 1 && this.primary === 'share-cover';
        this.speed = 0;
      }
      if (this.reasons.some(r => r !== 'share-cover')) this.coverAuto = false;
      if (this.pending) this.resumeSpeed = this.pending;
      this.pending = 0;
      return;
    }
    const speed = this.pending || (this.coverAuto && previous.includes('share-cover') ? this.resumeSpeed : 0);
    this.pending = 0;
    this.coverAuto = false;
    if (speed) this.start(speed);
    else if (previous.length) this.resumeSpeed = 0;
  }

  reset() {
    this.pause();
    this.lastSpeed = 1;
    this.reasons = [];
  }
}
