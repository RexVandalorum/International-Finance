import type { Portrait as P } from '../../sim/rail/player';

// A small engraved-looking likeness, built from parts: the face, the hair,
// the whiskers, a hat and a collar, in the sepia of a carte de visite.

const SKIN = ['#e9cfb0', '#d8b48c', '#b98a62'];
const HAIR: Record<P['hairColor'], string> = { black: '#231a14', brown: '#5b3a22', red: '#8f4a22', grey: '#8d8780', white: '#e4e0d8' };
const FACE_W = [22, 25, 28];

export function Portrait({ p, size = 96, label }: { p: P; size?: number; label?: string }) {
  const skin = SKIN[p.skin]!;
  const hair = HAIR[p.hairColor];
  const w = FACE_W[p.face]!;
  const cx = 50;
  const line = '#3a2a1c';
  return (
    <svg className="portrait" width={size} height={size * 1.2} viewBox="0 0 100 120" role="img" aria-label={label ?? 'Portrait'}>
      <defs>
        <radialGradient id="vignette" cx="50%" cy="45%" r="65%">
          <stop offset="60%" stopColor="#efe2c8" />
          <stop offset="100%" stopColor="#c9b38c" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="100" height="120" rx="6" fill="url(#vignette)" />
      {/* Coat and shirt */}
      <path d={`M10 120 Q14 88 ${cx - 18} 84 L${cx} 100 L${cx + 18} 84 Q86 88 90 120 Z`} fill="#2b2420" />
      <path d={`M${cx - 12} 84 L${cx} 104 L${cx + 12} 84 Z`} fill="#f4efe4" />
      {p.collar === 'cravat'
        ? <path d={`M${cx - 8} 86 Q${cx} 92 ${cx + 8} 86 L${cx + 4} 100 L${cx - 4} 100 Z`} fill="#1a1512" />
        : <path d={`M${cx - 9} 86 L${cx} 90 L${cx + 9} 86 L${cx + 9} 94 L${cx} 90 L${cx - 9} 94 Z`} fill="#1a1512" />}
      {/* Neck and head */}
      <rect x={cx - 7} y="70" width="14" height="16" fill={skin} />
      <ellipse cx={cx} cy="55" rx={w} ry="27" fill={skin} stroke={line} strokeWidth="0.8" />
      <ellipse cx={cx - w} cy="57" rx="3.5" ry="6" fill={skin} stroke={line} strokeWidth="0.6" />
      <ellipse cx={cx + w} cy="57" rx="3.5" ry="6" fill={skin} stroke={line} strokeWidth="0.6" />
      {/* Hair */}
      {p.hair === 'short' && <path d={`M${cx - w} 50 Q${cx - w} 26 ${cx} 27 Q${cx + w} 26 ${cx + w} 50 Q${cx + w - 3} 36 ${cx} 35 Q${cx - w + 3} 36 ${cx - w} 50 Z`} fill={hair} />}
      {p.hair === 'parted' && <path d={`M${cx - w} 52 Q${cx - w - 1} 24 ${cx + 2} 26 Q${cx + w + 1} 27 ${cx + w} 52 Q${cx + w - 4} 36 ${cx - 4} 34 L${cx - 6} 30 Q${cx - w + 2} 38 ${cx - w} 52 Z`} fill={hair} />}
      {p.hair === 'wild' && <path d={`M${cx - w - 5} 58 Q${cx - w - 8} 30 ${cx - 6} 24 Q${cx + 4} 20 ${cx + 14} 25 Q${cx + w + 9} 32 ${cx + w + 5} 58 Q${cx + w} 42 ${cx + 6} 36 Q${cx - 2} 33 ${cx - w + 2} 42 Z`} fill={hair} />}
      {p.hair === 'bald' && <path d={`M${cx - w} 56 Q${cx - w - 1} 42 ${cx - w + 4} 40 L${cx - w + 4} 56 Z M${cx + w} 56 Q${cx + w + 1} 42 ${cx + w - 4} 40 L${cx + w - 4} 56 Z`} fill={hair} />}
      {/* Eyes, brows, nose and mouth */}
      <path d={`M${cx - 13} 48 Q${cx - 8} 45 ${cx - 3} 48 M${cx + 3} 48 Q${cx + 8} 45 ${cx + 13} 48`} stroke={p.hair === 'bald' ? '#5b4a3a' : hair} strokeWidth="2" fill="none" />
      <circle cx={cx - 8} cy="53" r="1.7" fill={line} />
      <circle cx={cx + 8} cy="53" r="1.7" fill={line} />
      <path d={`M${cx} 54 L${cx - 2.5} 64 Q${cx} 66 ${cx + 2.5} 64`} stroke={line} strokeWidth="0.9" fill="none" />
      <path d={`M${cx - 6} 71 Q${cx} 73 ${cx + 6} 71`} stroke={line} strokeWidth="1" fill="none" />
      {/* Whiskers */}
      {(p.whiskers === 'mustache' || p.whiskers === 'full' || p.whiskers === 'goatee') && <path d={`M${cx - 11} 70 Q${cx - 6} 64 ${cx} 67 Q${cx + 6} 64 ${cx + 11} 70 Q${cx + 5} 69 ${cx} 70 Q${cx - 5} 69 ${cx - 11} 70 Z`} fill={hair} />}
      {p.whiskers === 'muttonchops' && <path d={`M${cx - w} 52 L${cx - w + 6} 52 Q${cx - w + 8} 70 ${cx - 6} 72 Q${cx - w + 1} 76 ${cx - w} 52 Z M${cx + w} 52 L${cx + w - 6} 52 Q${cx + w - 8} 70 ${cx + 6} 72 Q${cx + w - 1} 76 ${cx + w} 52 Z`} fill={hair} />}
      {p.whiskers === 'full' && <path d={`M${cx - w} 54 Q${cx - w + 2} 92 ${cx} 94 Q${cx + w - 2} 92 ${cx + w} 54 Q${cx + w - 6} 74 ${cx} 73 Q${cx - w + 6} 74 ${cx - w} 54 Z`} fill={hair} />}
      {p.whiskers === 'goatee' && <path d={`M${cx - 5} 74 Q${cx} 88 ${cx + 5} 74 Z`} fill={hair} />}
      {p.whiskers === 'chincurtain' && <path d={`M${cx - w} 54 Q${cx - w + 3} 90 ${cx} 92 Q${cx + w - 3} 90 ${cx + w} 54 Q${cx + w - 4} 78 ${cx} 76 Q${cx - w + 4} 78 ${cx - w} 54 Z`} fill={hair} />}
      {/* Hat, set down on the head to the brows' line */}
      <g transform="translate(0 7)">
        {p.hat === 'top' && <path d={`M${cx - w - 8} 33 L${cx + w + 8} 33 L${cx + w + 6} 29 L${cx + w - 2} 29 L${cx + w - 4} 2 L${cx - w + 4} 2 L${cx - w + 2} 29 L${cx - w - 6} 29 Z`} fill="#16110e" />}
        {p.hat === 'bowler' && <path d={`M${cx - w - 7} 36 Q${cx} 31 ${cx + w + 7} 36 L${cx + w + 5} 32 L${cx + w - 2} 31 Q${cx + w - 2} 12 ${cx} 12 Q${cx - w + 2} 12 ${cx - w + 2} 31 L${cx - w - 5} 32 Z`} fill="#16110e" />}
      </g>
      <rect x="0" y="0" width="100" height="120" rx="6" fill="#7a5a32" opacity="0.12" />
    </svg>
  );
}
