import { THEMES, useTheme, type ThemeId } from '../theme';

/** A small proof of a theme: its masthead, a strip of tape and a line of the share list. */
function Proof({ id }: { id: ThemeId }) {
  return (
    <div className="theme-proof" data-theme={id} aria-hidden="true">
      <div className="proof-head">
        <span className="proof-masthead">The Railway Times</span>
        <span className="proof-date">1 March 1845</span>
      </div>
      <div className="proof-tape"><span>The Money Market</span> Call money 4 per cent · Shares buoyant</div>
      <div className="proof-row">
        <span>London &amp; Birmingham</span>
        <span className="up">£224 +3</span>
        <span className="proof-button">Buy</span>
      </div>
      <div className="proof-row">
        <span>Great Western</span>
        <span className="down">£151 −2</span>
        <span className="proof-button">Buy</span>
      </div>
    </div>
  );
}

/** The look of the game, chosen from the main menu or the Game menu. */
export function ThemeOptions() {
  const [theme, setTheme] = useTheme();
  return (
    <fieldset className="theme-options">
      <legend>The look of the game</legend>
      <div className="theme-cards" role="radiogroup" aria-label="The look of the game">
        {THEMES.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={theme === t.id}
            className={`theme-card${theme === t.id ? ' active' : ''}`} onClick={() => setTheme(t.id)}>
            <Proof id={t.id} />
            <strong>{t.name}</strong>
            <span className="small quiet">{t.blurb}</span>
          </button>
        ))}
      </div>
      <p className="quiet small">The change is immediate and is kept for your next visit. Only colours and type change; the game plays the same.</p>
    </fieldset>
  );
}
