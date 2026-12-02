import { THEMES, useTheme, type ThemeId } from '../theme';
import { MAP_STYLES, useMapStyle, type MapStyle } from '../mapStyle';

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

/** The colours of a small proof of each map style: sea, land, prairie, woods, hills and peaks. */
const PROOF: Record<MapStyle, { paper: string; sea: string; shore: string; prairie: string; woods: string; hill: string; peak: string; tint?: string[] }> = {
  simple: { paper: '#f1e7d0', sea: '#dfe4da', shore: '#4f6b67', prairie: 'rgba(205,182,96,0.22)', woods: 'rgba(92,128,78,0.18)', hill: 'rgba(150,112,78,0.2)', peak: 'rgba(150,112,78,0.2)' },
  watercolor: { paper: '#f5edd8', sea: '#c9dbe0', shore: '#4a6f86', prairie: 'rgba(214,186,112,0.35)', woods: 'rgba(104,150,92,0.4)', hill: 'rgba(168,124,86,0.42)', peak: 'rgba(128,104,116,0.45)', tint: ['#f1c6c4', '#f0dea0', '#cfe0b6'] },
  relief: { paper: '#76994a', sea: '#2c5f97', shore: '#2f6fa8', prairie: '#c9b37a', woods: '#2f5f2c', hill: '#5e4028', peak: '#eef1f3' },
};

/** A corner of country in a map style: a coast, a river, prairie, woods and a range with its peak. */
function MapProof({ id }: { id: MapStyle }) {
  const c = PROOF[id];
  return (
    <svg className="map-proof" viewBox="0 0 220 96" aria-hidden="true">
      <rect width="220" height="96" fill={c.paper} />
      {c.tint && <>
        <path d="M0 0H92L86 96H0Z" fill={c.tint[0]} opacity="0.55" />
        <path d="M92 0H220V44L150 52L140 96H86Z" fill={c.tint[1]} opacity="0.55" />
        <path d="M150 52L220 44V96H140Z" fill={c.tint[2]} opacity="0.6" />
        <path d="M92 0L86 96M150 52L220 44M150 52L140 96" stroke="#3a3328" strokeWidth="0.7" strokeDasharray="5 2 1 2" fill="none" opacity="0.6" />
      </>}
      <path d="M0 62C30 58 44 70 60 80S90 96 96 96H0Z" fill={c.prairie} />
      <path d="M150 8C170 2 196 8 206 20S196 40 178 38S146 24 150 8Z" fill={c.woods} />
      <path d="M96 52L118 22L134 36L150 14L176 52Z" fill={c.hill} />
      {id !== 'simple' && <path d="M144 22L150 14L156 22L152 24Z M114 28L118 22L122 28Z" fill={c.peak} />}
      {id === 'simple' && <path d="M104 48l4-5 4 5M120 40l4-5 4 5M140 44l4-5 4 5M148 28l4-5 4 5" stroke="#6e5434" strokeWidth="0.8" fill="none" />}
      <path d="M220 60C200 64 192 76 188 96H220Z" fill={c.sea} stroke={c.shore} strokeWidth="1" />
      <path d="M190 84C170 80 150 86 130 74S100 66 70 58" stroke={c.shore} strokeWidth="1.6" fill="none" />
      <path d="M20 30C60 34 100 62 150 64S196 72 214 70" stroke="#7a2a20" strokeWidth="2.5" fill="none" />
      <circle cx="20" cy="30" r="4" fill="#fff8e8" stroke="#2a2418" strokeWidth="1.3" />
      <circle cx="150" cy="64" r="3.5" fill="#fff8e8" stroke="#2a2418" strokeWidth="1.3" />
    </svg>
  );
}

/** How the map is painted, chosen beside the look of the game. */
export function MapStyleOptions() {
  const [style, setStyle] = useMapStyle();
  return (
    <fieldset className="theme-options map-style-options">
      <legend>The map</legend>
      <div className="theme-cards" role="radiogroup" aria-label="How the map is painted">
        {MAP_STYLES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={style === m.id}
            className={`theme-card${style === m.id ? ' active' : ''}`} onClick={() => setStyle(m.id)}>
            <MapProof id={m.id} />
            <strong>{m.name}</strong>
            <span className="small quiet">{m.blurb}</span>
          </button>
        ))}
      </div>
      <p className="quiet small">The Terrain button on the map still turns the mountains, prairie and woods on and off in every style.</p>
    </fieldset>
  );
}
