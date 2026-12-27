import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AUTO_KEY, BACKUP_KEY } from './rail/saveStorage';

/** Where an autosave that would not open is set aside, so it is never lost. */
const SET_ASIDE = 'international-finance:rail:set-aside';

interface State { error: Error | null; stack: string }

/**
 * If the game fails while drawing, show what went wrong instead of a blank
 * page, with a way out that keeps the player's autosave.
 */
export class StartupGuard extends Component<{ children: ReactNode }, State> {
  state: State = { error: null, stack: '' };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(_error: unknown, info: ErrorInfo) {
    this.setState({ stack: info.componentStack ?? '' });
  }

  render() {
    const { error, stack } = this.state;
    if (!error) return this.props.children;
    const detail = `${error.name} ${error.message}\n${error.stack ?? ''}\n${stack}\n${navigator.userAgent}`;
    const setAside = () => {
      try {
        const s = globalThis.localStorage;
        const auto = s.getItem(AUTO_KEY);
        const backup = s.getItem(BACKUP_KEY);
        if (auto !== null || backup !== null) {
          s.setItem(`${SET_ASIDE}:${Date.now()}`, JSON.stringify({ auto, backup }));
          s.removeItem(AUTO_KEY);
          s.removeItem(BACKUP_KEY);
        }
      } catch { /* Storage may be full or shut. Reloading is still the best try. */ }
      location.reload();
    };
    return (
      <div className="title-screen startup-guard" role="alert">
        <div className="startup-guard-card">
          <h1>The Iron Barons</h1>
          <p>The game ran into a fault and stopped.</p>
          <p className="startup-guard-error">{error.message}</p>
          <div className="startup-guard-actions">
            <button type="button" onClick={() => location.reload()}>Try Again</button>
            <button type="button" onClick={setAside}
              data-tip="Puts your autosave to one side and opens the title page. Your saved games are not touched.">
              Open Without the Autosave</button>
            <button type="button" onClick={() => { void navigator.clipboard?.writeText(detail).catch(() => {}); }}>Copy Details</button>
          </div>
          <details><summary>Details</summary><pre>{detail}</pre></details>
        </div>
      </div>
    );
  }
}
