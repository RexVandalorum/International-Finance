import type { ReactNode } from 'react';

// Little pictures for big news, drawn pixel by pixel in the manner of a 1990s
// strategy game: a 96 × 56 grid, a sixteen-colour palette, and no smoothing.

export const PIX_W = 96;
export const PIX_H = 56;

const C = {
  ink: '#1b1a24', coat: '#2b2a3a', coat2: '#3f3d52', skin: '#e8b796', skinS: '#c58d6c',
  sky: '#6f9fd8', skyL: '#a9c8ee', dusk: '#5b4a78', night: '#24264a',
  wood: '#8a5a2b', woodD: '#5c3a1e', woodL: '#b07a42',
  marble: '#d6cfbf', marbleS: '#a59d8c', floor: '#6e4a3a', carpet: '#8c2f39',
  red: '#b83a32', gold: '#f2d14b', green: '#3f8f4a', greenD: '#2c6638', grass: '#6aa84f',
  grey: '#6b6f78', greyL: '#a7adb6', white: '#f4f1e8', smoke: '#d9dde6', smokeD: '#8b8f99',
  brick: '#9a4f36', brickD: '#6e3626', fire: '#f08a24', fireY: '#ffd84a', paper: '#efe3c6', blue: '#3a5ea8',
};
type Color = string;

/** A picture in progress: a list of filled rectangles on the pixel grid. */
class Painter {
  readonly px: { x: number; y: number; w: number; h: number; c: Color }[] = [];
  r(x: number, y: number, w: number, h: number, c: Color): this {
    if (w > 0 && h > 0) this.px.push({ x, y, w, h, c });
    return this;
  }
  dot(x: number, y: number, c: Color): this {
    return this.r(x, y, 1, 1, c);
  }
  /** A man in a frock coat, 5 wide and 12 tall from the top of his hat; arm up to vote or cheer. */
  man(x: number, y: number, o: { coat?: Color; hat?: 'top' | 'cap' | 'none'; arm?: boolean; face?: 'left' | 'right' } = {}): this {
    const coat = o.coat ?? C.coat;
    const hat = o.hat ?? 'top';
    if (hat === 'top') this.r(x + 1, y, 3, 2, C.ink).r(x, y + 2, 5, 1, C.ink);
    if (hat === 'cap') this.r(x + 1, y + 1, 3, 1, C.woodD).r(x, y + 2, 4, 1, C.woodD);
    this.r(x + 1, y + 3, 3, 2, C.skin);
    this.dot(o.face === 'left' ? x + 1 : x + 3, y + 3, C.skinS);
    this.r(x, y + 5, 5, 5, coat).dot(x + 2, y + 5, C.white);
    this.r(x + 1, y + 10, 1, 2, C.ink).r(x + 3, y + 10, 1, 2, C.ink);
    if (o.arm) this.r(x + 4, y + 2, 1, 3, coat).dot(x + 4, y + 1, C.skin);
    return this;
  }
  /** A seated figure seen from behind and above: hat and shoulders only. */
  seated(x: number, y: number, arm = false): this {
    this.r(x + 1, y, 3, 2, C.ink).r(x, y + 2, 5, 1, C.ink).r(x, y + 3, 5, 3, C.coat);
    if (arm) this.r(x + 4, y - 3, 1, 4, C.coat).dot(x + 4, y - 4, C.skin);
    return this;
  }
  /** An American 4-4-0, facing right, 26 wide and 14 tall. */
  loco(x: number, y: number, body: Color = C.green, trim: Color = C.gold): this {
    this.r(x + 18, y, 3, 2, C.ink).r(x + 17, y + 2, 5, 3, C.ink); // diamond stack
    this.r(x + 9, y + 5, 15, 5, body).r(x + 9, y + 5, 15, 1, trim); // boiler
    this.r(x + 13, y + 3, 2, 2, trim); // dome
    this.r(x + 23, y + 4, 2, 2, C.fireY); // headlamp
    this.r(x + 1, y + 1, 8, 9, C.red).r(x + 2, y + 2, 3, 3, C.skyL).r(x, y, 10, 1, C.ink); // cab
    this.r(x + 24, y + 10, 3, 2, C.red).r(x + 25, y + 12, 2, 1, C.red); // cowcatcher
    this.r(x, y + 10, 25, 1, C.ink);
    for (const wx of [x + 2, x + 8]) this.r(wx, y + 11, 4, 3, C.ink).dot(wx + 1, y + 12, C.red);
    for (const wx of [x + 16, x + 21]) this.r(wx, y + 12, 3, 2, C.ink);
    return this;
  }
  car(x: number, y: number, body: Color = C.woodL): this {
    this.r(x, y + 3, 18, 7, body).r(x - 1, y + 2, 20, 1, C.ink).r(x + 1, y + 5, 16, 2, C.paper);
    for (let i = 0; i < 4; i++) this.r(x + 2 + i * 4, y + 5, 2, 2, C.skyL);
    this.r(x + 1, y + 10, 4, 3, C.ink).r(x + 13, y + 10, 4, 3, C.ink);
    return this;
  }
  track(y: number, x0 = 0, x1 = PIX_W): this {
    for (let x = x0; x < x1; x += 4) this.r(x, y, 2, 2, C.woodD);
    return this.r(x0, y, x1 - x0, 1, C.greyL);
  }
  smoke(x: number, y: number, n = 4): this {
    for (let i = 0; i < n; i++) this.r(x - i * 5, y - i * 3, 4 + i, 3 + (i % 2), i % 2 ? C.smokeD : C.smoke);
    return this;
  }
  column(x: number, y: number, h: number): this {
    this.r(x - 1, y, 6, 2, C.marble).r(x, y + 2, 4, h - 4, C.marble).r(x + 3, y + 2, 1, h - 4, C.marbleS).r(x - 1, y + h - 2, 6, 2, C.marbleS);
    return this;
  }
  flame(x: number, y: number, s = 1): this {
    this.r(x, y + 2 * s, 4 * s, 3 * s, C.fire).r(x + s, y, 2 * s, 2 * s, C.fireY).r(x + s, y + 3 * s, 2 * s, 2 * s, C.fireY);
    return this;
  }
}

export type SceneId = 'charter' | 'won' | 'lost' | 'merger' | 'opened' | 'panic' | 'strike' | 'wreck' | 'fire' | 'scandal' | 'court' | 'election' | 'obituary';

const SCENES: Record<SceneId, (p: Painter) => void> = {
  // A statehouse chamber: columns, the Speaker's desk, rows of members with hands up.
  charter: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.marbleS).r(0, 0, PIX_W, 6, C.woodD).r(0, 6, PIX_W, 1, C.gold);
    for (const x of [6, 26, 66, 86]) p.column(x, 7, 26);
    p.r(34, 9, 20, 12, C.white); // flag
    for (let y = 9; y < 21; y += 3) p.r(34, y, 20, 2, C.red);
    p.r(34, 9, 8, 6, C.blue).dot(36, 11, C.white).dot(39, 11, C.white).dot(37, 13, C.white);
    p.r(30, 24, 36, 9, C.woodD).r(30, 24, 36, 1, C.woodL).man(57, 12, { arm: true, face: 'left' }); // dais and speaker
    p.r(0, 33, PIX_W, PIX_H - 33, C.carpet);
    for (let row = 0; row < 3; row++) {
      const y = 36 + row * 7;
      p.r(0, y + 5, PIX_W, 2, C.wood);
      for (let i = 0; i < 11; i++) p.seated(2 + i * 9 + (row % 2) * 4, y, (i * 7 + row * 3) % 5 < 3);
    }
  },
  // The board room: panelling, a portrait, the long table, and you in the chair.
  won: (p) => {
    p.r(0, 0, PIX_W, 34, C.woodD);
    for (let x = 2; x < PIX_W; x += 12) p.r(x, 4, 9, 24, C.wood).r(x + 1, 5, 7, 22, C.woodD);
    p.r(40, 5, 16, 18, C.gold).r(42, 7, 12, 14, C.night).r(45, 10, 6, 5, C.skin).r(43, 15, 10, 6, C.coat); // portrait
    p.r(0, 34, PIX_W, 22, C.floor);
    for (let i = 0; i < 5; i++) p.man(14 + i * 14, 24, { arm: i % 2 === 0 });
    p.r(8, 36, 80, 6, C.wood).r(8, 36, 80, 1, C.woodL).r(10, 42, 2, 10, C.woodD).r(84, 42, 2, 10, C.woodD);
    p.man(86, 22, { coat: C.red, arm: true, face: 'left' });
    p.r(60, 34, 5, 2, C.woodL).r(62, 32, 1, 2, C.woodD); // gavel
  },
  // The same room, the chair empty, and you going out the door.
  lost: (p) => {
    p.r(0, 0, PIX_W, 34, C.woodD);
    for (let x = 2; x < PIX_W; x += 12) p.r(x, 4, 9, 24, C.wood).r(x + 1, 5, 7, 22, C.woodD);
    p.r(78, 6, 14, 28, C.fireY).r(79, 7, 12, 27, C.skyL); // open door
    p.r(0, 34, PIX_W, 22, C.floor);
    for (let i = 0; i < 4; i++) p.man(10 + i * 14, 24, { face: 'right' });
    p.r(4, 36, 62, 6, C.wood).r(4, 36, 62, 1, C.woodL).r(6, 42, 2, 10, C.woodD).r(62, 42, 2, 10, C.woodD);
    p.r(66, 26, 6, 12, C.woodL).r(66, 26, 6, 2, C.woodD); // empty chair
    p.man(82, 22, { coat: C.red, face: 'right' });
  },
  // Two engines meet nose to nose under a gold dollar.
  merger: (p) => {
    p.r(0, 0, PIX_W, 38, C.skyL).r(0, 38, PIX_W, 18, C.grass);
    // a gold dollar sign
    p.r(47, 3, 2, 24, C.gold).r(42, 6, 12, 3, C.gold).r(41, 8, 3, 5, C.gold).r(42, 13, 12, 3, C.gold).r(52, 15, 3, 6, C.gold).r(42, 20, 12, 3, C.gold);
    p.track(50);
    p.loco(14, 36, C.blue).smoke(32, 32, 3);
    // the other engine, facing left
    const q = new Painter();
    q.loco(0, 0, C.red);
    for (const r of q.px) p.r(56 + (26 - r.x - r.w), 36 + r.y, r.w, r.h, r.c);
  },
  // A new line opens: bunting on the engine and a crowd cheering.
  opened: (p) => {
    p.r(0, 0, PIX_W, 34, C.sky).r(0, 22, PIX_W, 12, C.skyL);
    p.r(0, 26, 30, 8, C.greenD).r(22, 28, 40, 6, C.green).r(56, 25, 40, 9, C.greenD);
    p.r(0, 34, PIX_W, 22, C.grass).track(46);
    p.loco(52, 32).car(24, 33).smoke(68, 28, 5);
    for (let i = 0; i < 6; i++) p.r(56 + i * 3, 37, 2, 2, i % 3 === 0 ? C.red : i % 3 === 1 ? C.white : C.blue);
    for (let i = 0; i < 8; i++) p.man(2 + i * 6, 42, { arm: i % 2 === 0, hat: i % 3 === 0 ? 'cap' : 'top' });
  },
  // The Exchange, and a crowd on the steps.
  panic: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.dusk);
    p.r(14, 4, 68, 4, C.marble).r(20, 1, 56, 3, C.marbleS).r(14, 8, 68, 2, C.marbleS);
    for (let i = 0; i < 6; i++) p.column(18 + i * 12, 10, 24);
    p.r(10, 34, 76, 3, C.marble).r(6, 37, 84, 3, C.marbleS);
    for (let i = 0; i < 13; i++) p.man(2 + i * 7, 40 + (i % 2), { arm: i % 3 !== 1 });
    p.r(86, 4, 3, 22, C.red).r(83, 24, 9, 2, C.red).r(85, 26, 5, 2, C.red).r(86, 28, 3, 1, C.red); // falling arrow
  },
  // The roundhouse burns and the men stand in the yard.
  strike: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.night);
    p.r(10, 14, 52, 22, C.brick).r(10, 14, 52, 2, C.brickD);
    for (let i = 0; i < 4; i++) p.r(14 + i * 12, 22, 8, 14, C.ink).r(15 + i * 12, 23, 6, 2, C.fire);
    p.flame(16, 6, 2).flame(34, 4, 2).flame(50, 8, 2).smoke(70, 6, 5);
    p.r(0, 36, PIX_W, 20, C.floor).track(50);
    for (let i = 0; i < 11; i++) p.man(4 + i * 8, 38, { hat: 'cap', coat: i % 2 ? C.woodD : C.coat2, arm: i % 3 === 0 });
    p.r(70, 26, 14, 8, C.paper).r(76, 34, 1, 6, C.woodD).r(72, 28, 10, 1, C.ink).r(72, 31, 8, 1, C.ink); // placard
  },
  // An engine off the rails and a car on its side.
  wreck: (p) => {
    p.r(0, 0, PIX_W, 30, C.skyL).r(0, 30, PIX_W, 26, C.grass).track(44, 0, 40);
    for (let x = 40; x < PIX_W; x += 5) p.r(x, 44 + ((x / 5) % 3), 3, 1, C.greyL); // torn rails
    const q = new Painter();
    q.loco(0, 0);
    for (const r of q.px) p.r(52 + r.x + Math.floor(r.y / 4), 30 + r.y + Math.floor(r.x / 6), r.w, r.h, r.c);
    p.r(20, 38, 14, 10, C.woodL).r(20, 38, 14, 1, C.ink).r(18, 40, 2, 4, C.ink).r(34, 42, 2, 4, C.ink);
    p.smoke(66, 24, 5).flame(70, 30, 1);
    p.man(6, 36, { arm: true, hat: 'cap' });
  },
  // A city on fire at night.
  fire: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.night);
    const heights = [18, 26, 14, 30, 20, 24, 16, 28, 22];
    heights.forEach((h, i) => {
      const x = i * 11;
      p.r(x, 44 - h, 10, h, i % 2 ? C.brick : C.brickD);
      for (let wy = 46 - h; wy < 40; wy += 5) p.r(x + 2, wy, 2, 2, C.fireY).r(x + 6, wy, 2, 2, C.fire);
      p.flame(x + 2, 36 - h, 2);
    });
    p.smoke(80, 6, 6).smoke(40, 4, 5);
    p.r(0, 44, PIX_W, 12, C.floor);
    for (let i = 0; i < 6; i++) p.man(10 + i * 14, 44, { arm: true });
  },
  // The morning paper with the story on the front page.
  scandal: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.woodD);
    p.r(14, 2, 68, 52, C.paper).r(16, 4, 64, 6, C.ink).r(18, 6, 60, 2, C.paper);
    p.r(16, 12, 64, 1, C.ink);
    p.r(18, 15, 26, 18, C.greyL).r(26, 18, 10, 9, C.skin).r(25, 16, 12, 3, C.ink).r(23, 27, 16, 6, C.coat);
    for (let y = 15; y < 50; y += 3) p.r(48, y, 30, 1, C.grey);
    for (let y = 36; y < 50; y += 3) p.r(18, y, 26, 1, C.grey);
    p.r(48, 15, 30, 2, C.red);
  },
  // A courtroom: the judge's bench, the receiver's papers.
  court: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.woodD);
    for (const x of [8, 84]) p.column(x, 2, 34);
    p.r(28, 8, 40, 6, C.blue).r(44, 8, 8, 6, C.gold);
    p.r(24, 26, 48, 12, C.wood).r(24, 26, 48, 2, C.woodL).man(45, 14, { coat: C.ink, hat: 'none' });
    p.r(52, 22, 5, 2, C.woodL).r(54, 20, 1, 2, C.woodD);
    p.r(0, 38, PIX_W, 18, C.floor);
    for (let i = 0; i < 6; i++) p.seated(6 + i * 15, 44);
  },
  // Voters line up at the ballot box under the flag.
  election: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.marbleS).r(0, 0, PIX_W, 4, C.woodD);
    p.r(60, 6, 28, 14, C.red);
    for (let y = 8; y < 20; y += 4) p.r(60, y, 28, 2, C.white);
    p.r(60, 6, 10, 7, C.blue);
    p.r(0, 40, PIX_W, 16, C.floor);
    p.r(64, 30, 18, 10, C.woodL).r(64, 30, 18, 1, C.woodD).r(70, 30, 6, 1, C.ink).r(68, 40, 2, 6, C.woodD).r(76, 40, 2, 6, C.woodD);
    p.r(71, 26, 4, 4, C.paper);
    for (let i = 0; i < 7; i++) p.man(4 + i * 8, 30, { face: 'right' });
  },
  // The paper with its column rules turned black, for a death.
  obituary: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.night);
    p.r(14, 2, 68, 52, C.paper).r(14, 2, 68, 2, C.ink).r(14, 52, 68, 2, C.ink).r(14, 2, 2, 52, C.ink).r(80, 2, 2, 52, C.ink);
    p.r(18, 6, 60, 5, C.ink);
    p.r(34, 14, 28, 26, C.ink).r(36, 16, 24, 22, C.greyL).r(42, 20, 12, 10, C.skin).r(40, 17, 16, 4, C.ink).r(39, 30, 18, 8, C.coat);
    for (let y = 43; y < 50; y += 3) p.r(20, y, 56, 1, C.grey);
  },
};

/** One scene, drawn at whatever size its box gives it. */
export function PixelScene({ scene, label }: { scene: SceneId; label: string }): ReactNode {
  const p = new Painter();
  SCENES[scene](p);
  return (
    <svg className="pixel-scene" viewBox={`0 0 ${PIX_W} ${PIX_H}`} shapeRendering="crispEdges" role="img" aria-label={label}>
      {p.px.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />)}
    </svg>
  );
}

/** Which picture, if any, goes with an item of news. `mine` tells whether a road named in it is yours. */
export function sceneFor(text: string, kind: string, mine: boolean): SceneId | null {
  if (/shot dead|dies|is shot|files for bankruptcy|ruined/i.test(text) && (kind === 'rivals' || kind === 'scandal' || kind === 'event')) return 'obituary';
  if (kind === 'control' && /buys the|takes over the/.test(text)) return 'merger';
  if (kind === 'control' && /You lose the chair|outvotes you/.test(text)) return 'lost';
  if (kind === 'control' && /You take the chair|take the chair from|Your slate wins/.test(text)) return 'won';
  if (/charter/i.test(text) && /grants|passes|turns down|refuses/i.test(text)) return 'charter';
  if (kind === 'politics' && /election/i.test(text) && /you|your/i.test(text)) return 'election';
  if (/receiver/i.test(text) && mine) return 'court';
  if (kind === 'event' && /fire/i.test(text)) return 'fire';
  if (kind === 'event' && /panic|Black Friday|fails in London/i.test(text)) return 'panic';
  if (kind === 'event' && /golden spike/i.test(text)) return 'opened';
  if (kind === 'event' && /strike/i.test(text) && !/peters out/i.test(text)) return 'strike';
  if (kind === 'event' && /wreck|collision|derail/i.test(text)) return 'wreck';
  if (kind === 'event' && /exposes|Erie War/i.test(text)) return 'scandal';
  if (kind === 'scandal') return /court|suit|warrant|indict/i.test(text) ? 'court' : 'scandal';
  if (kind === 'building' && /opens its line/.test(text) && mine) return 'opened';
  return null;
}
