import type { HairColor, Portrait, PortraitTune } from '../../sim/rail/player';

// The sitter: the man the painter looks at. A face built from the portrait's
// parts and the player's fine work, modelled in light and shade the way a
// sitter is lit in a studio, from a high window to one side. It is drawn as
// SVG; the painter then paints it.

export const SKIN_TONES = ['#e8c6a6', '#d2a27c', '#a8744e', '#7a4e32'];
export const HAIR_TONES: Record<HairColor, string> = { black: '#1f1712', brown: '#563620', red: '#8a4320', grey: '#8a847c', white: '#ddd8cf' };
export const EYE_TONES = ['#4a3220', '#6b4a2a', '#4f6470', '#56684a', '#2f2a26'];
export const COAT_TONES = ['#1e1a17', '#2a2622', '#2b2f36', '#3a2c22', '#2e3428'];
export const BACKDROPS = ['#4a3b2a', '#4b4a32', '#55291f', '#373c40', '#2a221c'];
const FACE_W = [22, 25, 28];

const HEX = /^#[0-9a-f]{6}$/i;
/** A colour from a save is used only if it is plainly a colour. */
export const colour = (v: string | undefined, fallback: string) => (v && HEX.test(v) ? v : fallback);

/** Lighten (k > 0) toward white or darken (k < 0) toward black. */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)));
  return `#${ch.map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('')}`;
}

const clamp = (v: number | undefined) => Math.max(-1, Math.min(1, Number.isFinite(v) ? v! : 0));
const f = (n: number) => n.toFixed(2);

/** Where every feature goes, from the parts and the fine work. */
export function layout(p: Portrait) {
  const t: PortraitTune = p.tune ?? {};
  const cx = 50;
  const w = FACE_W[p.face]! + 3 * clamp(t.faceWidth);
  const top = 28 - 3 * clamp(t.faceLength);
  const chin = 82 + 4 * clamp(t.faceLength) + 2 * clamp(t.chin);
  const eyeY = top + (chin - top) * 0.47;
  const eyeDx = 8 + 1.6 * clamp(t.eyeSpacing);
  const eyeR = 2.6 * (1 + 0.25 * clamp(t.eyeSize));
  const browY = eyeY - 5 - 1.6 * clamp(t.browHeight);
  const browW = 1.8 + 0.9 * clamp(t.browWeight);
  const nose = eyeY + 11 + 2.5 * clamp(t.noseLength);
  const noseW = 3 + 1.1 * clamp(t.noseWidth);
  const mouth = nose + (chin - nose) * 0.4;
  const mouthW = 6 + 1.8 * clamp(t.mouthWidth);
  const lip = 1.2 + 0.6 * clamp(t.lips);
  const jawW = w * (0.62 + 0.16 * clamp(t.jaw));
  const chinW = 4 + 2 * clamp(t.jaw) + 1.2 * clamp(t.chin);
  return { cx, w, top, chin, eyeY, eyeDx, eyeR, browY, browW, nose, noseW, mouth, mouthW, lip, jawW, chinW };
}

/** The outline of the face, temple to jaw to chin and back. */
function headPath(L: ReturnType<typeof layout>): string {
  const { cx, w, top, chin, eyeY, jawW, chinW } = L;
  const side = (s: 1 | -1) =>
    `C${f(cx + s * w * 0.82)} ${f(top)} ${f(cx + s * w)} ${f(eyeY - 14)} ${f(cx + s * w)} ${f(eyeY)} ` +
    `C${f(cx + s * w)} ${f(eyeY + 11)} ${f(cx + s * (jawW + 2))} ${f(chin - 12)} ${f(cx + s * jawW)} ${f(chin - 6)} ` +
    `C${f(cx + s * (jawW - 3))} ${f(chin - 1)} ${f(cx + s * chinW)} ${f(chin)} ${f(cx)} ${f(chin)}`;
  // Down the right side to the chin, then back up the left by the mirror of the same curves.
  const back = `C${f(cx - chinW)} ${f(chin)} ${f(cx - (jawW - 3))} ${f(chin - 1)} ${f(cx - jawW)} ${f(chin - 6)} ` +
    `C${f(cx - (jawW + 2))} ${f(chin - 12)} ${f(cx - w)} ${f(eyeY + 11)} ${f(cx - w)} ${f(eyeY)} ` +
    `C${f(cx - w)} ${f(eyeY - 14)} ${f(cx - w * 0.82)} ${f(top)} ${f(cx)} ${f(top)}`;
  return `M${f(cx)} ${f(top)} ${side(1)} ${back} Z`;
}

/** The sitter as an SVG document, `width` pixels across and a fifth again as tall. */
export function sitterSvg(p: Portrait, width = 240): string {
  const t: PortraitTune = p.tune ?? {};
  const L = layout(p);
  const { cx, w, top, chin, eyeY, eyeDx, eyeR, browY, browW, nose, noseW, mouth, mouthW, lip } = L;
  const skin = colour(t.skin, SKIN_TONES[p.skin] ?? SKIN_TONES[0]!);
  const hair = colour(t.hair, HAIR_TONES[p.hairColor]);
  const eyes = colour(t.eyes, EYE_TONES[0]!);
  const coat = colour(t.coat, COAT_TONES[0]!);
  const back = colour(t.backdrop, BACKDROPS[0]!);
  const lx = t.light === 'right' ? 1 : -1;
  const lines = Math.max(0, Math.min(1, t.lines ?? 0.3));
  const dy = top - 28;
  const whiskY = (chin - 82) * 0.8;
  const dark = shade(skin, -0.38);
  const lid = shade(skin, -0.55);
  const brow = p.hair === 'bald' && p.hairColor !== 'white' ? shade(hair, 0.1) : hair;
  const lipC = '#a85a4c';
  const parts: string[] = [];
  const add = (s: string) => parts.push(s);

  add(`<defs>
<radialGradient id="bg" cx="${50 + lx * 14}%" cy="38%" r="75%"><stop offset="0%" stop-color="${shade(back, 0.28)}"/><stop offset="55%" stop-color="${back}"/><stop offset="100%" stop-color="${shade(back, -0.6)}"/></radialGradient>
<radialGradient id="face" cx="${50 + lx * 16}%" cy="38%" r="70%"><stop offset="0%" stop-color="${shade(skin, 0.22)}"/><stop offset="55%" stop-color="${skin}"/><stop offset="100%" stop-color="${shade(skin, -0.3)}"/></radialGradient>
<linearGradient id="coat" x1="${lx < 0 ? 0 : 1}" y1="0" x2="${lx < 0 ? 1 : 0}" y2="0.4"><stop offset="0%" stop-color="${shade(coat, 0.22)}"/><stop offset="60%" stop-color="${coat}"/><stop offset="100%" stop-color="${shade(coat, -0.5)}"/></linearGradient>
<linearGradient id="hair" x1="${lx < 0 ? 0 : 1}" y1="0" x2="${lx < 0 ? 1 : 0}" y2="1"><stop offset="0%" stop-color="${shade(hair, 0.25)}"/><stop offset="100%" stop-color="${shade(hair, -0.35)}"/></linearGradient>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
<filter id="softer" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
<clipPath id="head"><path d="${headPath(L)}"/></clipPath>
</defs>`);
  // The studio: a dark warm ground, lighter behind the head on the side of the light.
  add(`<rect width="100" height="120" fill="url(#bg)"/>`);
  // Coat, waistcoat and shirt.
  add(`<path d="M4 120 Q8 92 ${cx - 20} 86 L${cx} 104 L${cx + 20} 86 Q92 92 96 120 Z" fill="url(#coat)"/>`);
  add(`<path d="M${cx - 13} 85 L${cx} 108 L${cx + 13} 85 Z" fill="#e9e1d2"/>`);
  add(`<path d="M${cx - 13} 85 L${cx} 108 L${cx - 4} 94 Z" fill="${shade('#e9e1d2', -0.18)}" opacity="${lx < 0 ? 0 : 0.8}"/>`);
  add(`<path d="M${cx + 13} 85 L${cx} 108 L${cx + 4} 94 Z" fill="${shade('#e9e1d2', -0.18)}" opacity="${lx < 0 ? 0.8 : 0}"/>`);
  add(p.collar === 'cravat'
    ? `<path d="M${cx - 9} 87 Q${cx} 93 ${cx + 9} 87 L${cx + 4.5} 101 L${cx - 4.5} 101 Z" fill="#15110f"/>`
    : `<path d="M${cx - 10} 87 L${cx} 91 L${cx + 10} 87 L${cx + 10} 95 L${cx} 91 L${cx - 10} 95 Z" fill="#15110f"/>`);
  // Neck, with the jaw's shadow on it.
  add(`<path d="M${cx - 8} ${f(chin - 10)} L${cx - 8} 89 Q${cx} 93 ${cx + 8} 89 L${cx + 8} ${f(chin - 10)} Z" fill="${shade(skin, -0.12)}"/>`);
  add(`<ellipse cx="${cx}" cy="${f(chin + 2)}" rx="10" ry="4" fill="${dark}" opacity="0.7" filter="url(#soft)"/>`);
  // Ears.
  for (const s of [-1, 1]) add(`<ellipse cx="${f(cx + s * w)}" cy="${f(eyeY + 3)}" rx="3.6" ry="6.4" fill="${s === lx ? shade(skin, 0.05) : shade(skin, -0.2)}"/>`);
  // The head, lit from one side.
  add(`<path d="${headPath(L)}" fill="url(#face)"/>`);
  add(`<g clip-path="url(#head)">`);
  // The far side in shadow, the cheek turning away.
  add(`<ellipse cx="${f(cx - lx * w * 0.95)}" cy="${f(eyeY + 6)}" rx="${f(w * 0.55)}" ry="${f((chin - top) * 0.55)}" fill="${dark}" opacity="0.55" filter="url(#softer)"/>`);
  // Eye sockets and the shadow under the brow.
  for (const s of [-1, 1]) add(`<ellipse cx="${f(cx + s * eyeDx)}" cy="${f(eyeY - 0.5)}" rx="${f(eyeR * 2.1)}" ry="${f(eyeR * 1.4)}" fill="${dark}" opacity="${s === lx ? 0.35 : 0.5}" filter="url(#soft)"/>`);
  // The cheeks' colour, and the forehead's light.
  for (const s of [-1, 1]) add(`<ellipse cx="${f(cx + s * w * 0.55)}" cy="${f(eyeY + 9)}" rx="5" ry="3.6" fill="#c0614f" opacity="0.2" filter="url(#soft)"/>`);
  add(`<ellipse cx="${f(cx + lx * 5)}" cy="${f(top + (eyeY - top) * 0.45)}" rx="${f(w * 0.45)}" ry="5" fill="${shade(skin, 0.35)}" opacity="0.45" filter="url(#softer)"/>`);
  // Lines of age.
  if (lines > 0) {
    const o = f(0.15 + 0.45 * lines);
    for (let k = 0; k < 1 + Math.round(lines * 2); k++) {
      const y = top + (browY - top) * (0.45 + 0.17 * k);
      add(`<path d="M${f(cx - w * 0.45)} ${f(y)} Q${cx} ${f(y - 1.4)} ${f(cx + w * 0.45)} ${f(y)}" stroke="${dark}" stroke-width="0.6" fill="none" opacity="${o}"/>`);
    }
    for (const s of [-1, 1]) {
      add(`<path d="M${f(cx + s * (noseW + 1.5))} ${f(nose - 1)} Q${f(cx + s * (mouthW + 2.5))} ${f(mouth - 2)} ${f(cx + s * (mouthW + 1))} ${f(mouth + 4)}" stroke="${dark}" stroke-width="${f(0.6 + 0.5 * lines)}" fill="none" opacity="${o}"/>`);
      add(`<path d="M${f(cx + s * (eyeDx + eyeR * 1.9))} ${f(eyeY - 1)} l${f(s * 2.4)} -1.2 M${f(cx + s * (eyeDx + eyeR * 1.9))} ${f(eyeY + 0.6)} l${f(s * 2.4)} 0.8" stroke="${dark}" stroke-width="0.4" fill="none" opacity="${o}"/>`);
    }
  }
  // Nose: the lit side of the bridge, the shadow side, the tip and the nostrils.
  add(`<path d="M${f(cx - lx * 1)} ${f(eyeY + 1)} L${f(cx - lx * (noseW - 0.5))} ${f(nose - 2)}" stroke="${dark}" stroke-width="1.6" opacity="0.55" filter="url(#soft)"/>`);
  add(`<path d="M${f(cx + lx * 0.6)} ${f(eyeY + 2)} L${f(cx + lx * 0.4)} ${f(nose - 3)}" stroke="${shade(skin, 0.4)}" stroke-width="1" opacity="0.6" filter="url(#soft)"/>`);
  add(`<ellipse cx="${cx}" cy="${f(nose - 1.4)}" rx="${f(noseW * 0.7)}" ry="2" fill="${shade(skin, 0.12)}"/>`);
  add(`<ellipse cx="${cx}" cy="${f(nose + 1.2)}" rx="${f(noseW + 1)}" ry="1.3" fill="${dark}" opacity="0.6" filter="url(#soft)"/>`);
  for (const s of [-1, 1]) add(`<ellipse cx="${f(cx + s * noseW * 0.55)}" cy="${f(nose)}" rx="0.95" ry="0.6" fill="${shade(skin, -0.6)}"/>`);
  // Mouth: the upper lip in shadow, the lower catching the light, and the shadow under it.
  add(`<path d="M${f(cx - mouthW)} ${f(mouth)} Q${f(cx - mouthW * 0.4)} ${f(mouth - lip)} ${cx} ${f(mouth - lip * 0.5)} Q${f(cx + mouthW * 0.4)} ${f(mouth - lip)} ${f(cx + mouthW)} ${f(mouth)} Z" fill="${shade(lipC, -0.3)}"/>`);
  add(`<path d="M${f(cx - mouthW * 0.9)} ${f(mouth)} Q${cx} ${f(mouth + lip * 1.6)} ${f(cx + mouthW * 0.9)} ${f(mouth)} Z" fill="${lipC}"/>`);
  add(`<path d="M${f(cx - mouthW)} ${f(mouth)} Q${cx} ${f(mouth + 0.6)} ${f(cx + mouthW)} ${f(mouth)}" stroke="${shade(lipC, -0.6)}" stroke-width="0.6" fill="none"/>`);
  add(`<ellipse cx="${cx}" cy="${f(mouth + lip * 1.6 + 1.6)}" rx="${f(mouthW * 0.55)}" ry="1.1" fill="${dark}" opacity="0.45" filter="url(#soft)"/>`);
  add(`</g>`);
  // Eyes: the white, the iris, the pupil, the lid and the light in them.
  for (const s of [-1, 1]) {
    const x = cx + s * eyeDx;
    const almond = `M${f(x - eyeR * 1.6)} ${f(eyeY)} Q${f(x)} ${f(eyeY - eyeR * 1.15)} ${f(x + eyeR * 1.6)} ${f(eyeY)} Q${f(x)} ${f(eyeY + eyeR * 0.85)} ${f(x - eyeR * 1.6)} ${f(eyeY)} Z`;
    add(`<clipPath id="eye${s}"><path d="${almond}"/></clipPath>`);
    add(`<path d="${almond}" fill="${s === lx ? '#ddd2c0' : '#bfb3a2'}"/>`);
    add(`<g clip-path="url(#eye${s})"><circle cx="${f(x)}" cy="${f(eyeY)}" r="${f(eyeR * 0.68)}" fill="${eyes}"/><circle cx="${f(x)}" cy="${f(eyeY)}" r="${f(eyeR * 0.3)}" fill="#0e0b09"/><rect x="${f(x - eyeR * 2)}" y="${f(eyeY - eyeR * 1.4)}" width="${f(eyeR * 4)}" height="${f(eyeR * 0.75)}" fill="${lid}" opacity="0.45"/></g>`);
    add(`<path d="M${f(x - eyeR * 1.7)} ${f(eyeY + 0.1)} Q${f(x)} ${f(eyeY - eyeR * 1.25)} ${f(x + eyeR * 1.7)} ${f(eyeY + 0.1)}" stroke="${lid}" stroke-width="0.9" fill="none"/>`);
    add(`<path d="M${f(x - eyeR * 1.4)} ${f(eyeY - eyeR * 1.15)} Q${f(x)} ${f(eyeY - eyeR * 2)} ${f(x + eyeR * 1.5)} ${f(eyeY - eyeR * 1.05)}" stroke="${dark}" stroke-width="0.5" fill="none" opacity="0.6"/>`);
    add(`<circle cx="${f(x + lx * eyeR * 0.25)}" cy="${f(eyeY - eyeR * 0.25)}" r="${f(eyeR * 0.13)}" fill="#fff" opacity="0.85"/>`);
    // Brows.
    add(`<path d="M${f(x - s * 5.5)} ${f(browY + 1)} Q${f(x - s * 0.5)} ${f(browY - 1.8)} ${f(x + s * 5.5)} ${f(browY + 0.6)}" stroke="${brow}" stroke-width="${f(browW)}" stroke-linecap="round" fill="none" opacity="0.92"/>`);
  }
  // Hair, set to the top of the head.
  add(`<g transform="translate(0 ${f(dy)})" fill="url(#hair)">`);
  const ww = w;
  if (p.hair === 'short') add(`<path d="M${f(cx - ww)} 50 Q${f(cx - ww)} 25 ${cx} 26 Q${f(cx + ww)} 25 ${f(cx + ww)} 50 Q${f(cx + ww - 3)} 36 ${cx} 35 Q${f(cx - ww + 3)} 36 ${f(cx - ww)} 50 Z"/>`);
  if (p.hair === 'parted') add(`<path d="M${f(cx - ww - 0.5)} 53 Q${f(cx - ww - 1.5)} 23 ${cx + 2} 25 Q${f(cx + ww + 1.5)} 26 ${f(cx + ww + 0.5)} 53 Q${f(cx + ww - 4)} 36 ${cx - 4} 34 L${cx - 6} 30 Q${f(cx - ww + 2)} 38 ${f(cx - ww - 0.5)} 53 Z"/>`);
  if (p.hair === 'wild') add(`<path d="M${f(cx - ww - 6)} 60 Q${f(cx - ww - 9)} 29 ${cx - 6} 22 Q${cx + 4} 18 ${cx + 14} 23 Q${f(cx + ww + 10)} 31 ${f(cx + ww + 6)} 60 Q${f(cx + ww)} 42 ${cx + 6} 36 Q${cx - 2} 33 ${f(cx - ww + 2)} 42 Z"/>`);
  if (p.hair === 'bald') add(`<path d="M${f(cx - ww - 0.5)} 57 Q${f(cx - ww - 1.5)} 42 ${f(cx - ww + 4)} 40 L${f(cx - ww + 4)} 57 Z M${f(cx + ww + 0.5)} 57 Q${f(cx + ww + 1.5)} 42 ${f(cx + ww - 4)} 40 L${f(cx + ww - 4)} 57 Z"/>`);
  add(`</g>`);
  // Whiskers, hung from the jaw.
  add(`<g transform="translate(0 ${f(whiskY)})" fill="url(#hair)">`);
  if (p.whiskers === 'mustache' || p.whiskers === 'full' || p.whiskers === 'goatee') {
    add(`<path d="M${f(cx - mouthW - 5)} ${f(mouth - 1 - whiskY)} Q${f(cx - 6)} ${f(mouth - 7 - whiskY)} ${cx} ${f(mouth - 4 - whiskY)} Q${f(cx + 6)} ${f(mouth - 7 - whiskY)} ${f(cx + mouthW + 5)} ${f(mouth - 1 - whiskY)} Q${f(cx + 5)} ${f(mouth - 2 - whiskY)} ${cx} ${f(mouth - 1 - whiskY)} Q${f(cx - 5)} ${f(mouth - 2 - whiskY)} ${f(cx - mouthW - 5)} ${f(mouth - 1 - whiskY)} Z"/>`);
  }
  if (p.whiskers === 'muttonchops') add(`<path d="M${f(cx - w)} 52 L${f(cx - w + 6)} 52 Q${f(cx - w + 8)} 70 ${cx - 6} 72 Q${f(cx - w + 1)} 76 ${f(cx - w)} 52 Z M${f(cx + w)} 52 L${f(cx + w - 6)} 52 Q${f(cx + w - 8)} 70 ${cx + 6} 72 Q${f(cx + w - 1)} 76 ${f(cx + w)} 52 Z"/>`);
  if (p.whiskers === 'full') add(`<path d="M${f(cx - w - 0.5)} 54 Q${f(cx - w + 2)} 94 ${cx} 96 Q${f(cx + w - 2)} 94 ${f(cx + w + 0.5)} 54 Q${f(cx + w - 6)} 76 ${cx} 75 Q${f(cx - w + 6)} 76 ${f(cx - w - 0.5)} 54 Z"/>`);
  if (p.whiskers === 'goatee') add(`<path d="M${cx - 5} 75 Q${cx} 89 ${cx + 5} 75 Z"/>`);
  if (p.whiskers === 'chincurtain') add(`<path d="M${f(cx - w - 0.5)} 54 Q${f(cx - w + 3)} 92 ${cx} 94 Q${f(cx + w - 3)} 92 ${f(cx + w + 0.5)} 54 Q${f(cx + w - 4)} 80 ${cx} 78 Q${f(cx - w + 4)} 80 ${f(cx - w - 0.5)} 54 Z"/>`);
  add(`</g>`);
  // A hat, set down to the brows' line.
  add(`<g transform="translate(0 ${f(7 + dy)})" fill="#15100d">`);
  if (p.hat === 'top') add(`<path d="M${f(cx - w - 8)} 33 L${f(cx + w + 8)} 33 L${f(cx + w + 6)} 29 L${f(cx + w - 2)} 29 L${f(cx + w - 4)} 2 L${f(cx - w + 4)} 2 L${f(cx - w + 2)} 29 L${f(cx - w - 6)} 29 Z"/><path d="M${f(cx + lx * (w - 7))} 4 L${f(cx + lx * (w - 9))} 28" stroke="#4a4038" stroke-width="2.5" opacity="0.6" filter="url(#soft)"/>`);
  if (p.hat === 'bowler') add(`<path d="M${f(cx - w - 7)} 36 Q${cx} 31 ${f(cx + w + 7)} 36 L${f(cx + w + 5)} 32 L${f(cx + w - 2)} 31 Q${f(cx + w - 2)} 12 ${cx} 12 Q${f(cx - w + 2)} 12 ${f(cx - w + 2)} 31 L${f(cx - w - 5)} 32 Z"/>`);
  add(`</g>`);
  const h = Math.round(width * 1.2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="${width}" height="${h}">${parts.join('')}</svg>`;
}

/** The sitter as a data URI, for an <img> or for the painter's canvas. */
export const sitterUrl = (p: Portrait, width = 240) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sitterSvg(p, width))}`;
