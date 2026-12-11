import type { ReactNode } from 'react';

// Little pictures for big news, drawn pixel by pixel in the manner of a late
// 1990s strategy game: a 96 × 56 grid, a small palette, dithered blends where
// a painter would shade, and no smoothing.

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
/** A colour, or two colours dithered in a checkerboard: `a|b`. */
type Color = string;
const W = 96;
const H = 56;
/** Two colours dithered together, for a shade between them. */
const mix = (a: string, b: string): Color => `${a}|${b}`;

/** A picture in progress: a list of filled rectangles on the pixel grid. */
class Painter {
  readonly px: { x: number; y: number; w: number; h: number; c: Color }[] = [];
  // Dithered colours are kept as `a|b` until the picture is drawn.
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
  /** Horizontal bands of colour from y down, each blended into the next by a dithered row pair, as a sky is painted. */
  bands(y: number, colors: Color[], h: number): this {
    colors.forEach((c, i) => {
      const at = y + i * (h + 2);
      this.r(0, at, W, h, c);
      const next = colors[i + 1];
      if (next) this.r(0, at + h, W, 2, mix(c, next));
    });
    return this;
  }
  /** A woman in a long dress, 7 wide and 22 tall from the top of her hair. */
  woman(x: number, y: number, dress: Color = C.blue, apron = false): this {
    this.r(x + 2, y, 3, 2, C.woodD).r(x + 2, y + 2, 3, 3, C.skin);
    this.r(x + 1, y + 5, 5, 6, dress).r(x, y + 11, 7, 11, dress).r(x, y + 21, 7, 1, mix(dress, C.ink));
    if (apron) this.r(x + 2, y + 11, 3, 9, C.white);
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

export type SceneId =
  | 'charter' | 'won' | 'lost' | 'opened' | 'panic' | 'strike' | 'wreck' | 'court' | 'election' | 'defected'
  | 'wedding' | 'birth' | 'mansion' | 'jail' | 'warrant' | 'hearing' | 'shot' | 'margin' | 'fortune' | 'richest';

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
  // A new line opens: bunting on the engine and a crowd cheering.
  opened: (p) => {
    p.bands(0, [C.blue, C.sky, C.skyL], 8).r(0, 30, PIX_W, 4, C.skyL);
    p.r(0, 26, 30, 8, C.greenD).r(22, 28, 40, 6, C.green).r(56, 25, 40, 9, C.greenD);
    p.r(0, 34, PIX_W, 22, C.grass).track(46);
    p.loco(52, 32).car(24, 33).smoke(68, 28, 5);
    for (let i = 0; i < 6; i++) p.r(56 + i * 3, 37, 2, 2, i % 3 === 0 ? C.red : i % 3 === 1 ? C.white : C.blue);
    for (let i = 0; i < 8; i++) p.man(2 + i * 6, 42, { arm: i % 2 === 0, hat: i % 3 === 0 ? 'cap' : 'top' });
  },
  // The Exchange, and a crowd on the steps.
  panic: (p) => {
    p.r(0, 0, PIX_W, PIX_H, C.dusk).bands(0, [C.night, C.dusk, C.red], 8);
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
    p.bands(0, [C.sky, C.skyL, C.smoke], 8).r(0, 30, PIX_W, 26, C.grass).r(0, 30, PIX_W, 2, mix(C.grass, C.greenD)).track(44, 0, 40);
    for (let x = 40; x < PIX_W; x += 5) p.r(x, 44 + ((x / 5) % 3), 3, 1, C.greyL); // torn rails
    const q = new Painter();
    q.loco(0, 0);
    for (const r of q.px) p.r(52 + r.x + Math.floor(r.y / 4), 30 + r.y + Math.floor(r.x / 6), r.w, r.h, r.c);
    p.r(20, 38, 14, 10, C.woodL).r(20, 38, 14, 1, C.ink).r(18, 40, 2, 4, C.ink).r(34, 42, 2, 4, C.ink);
    p.smoke(66, 24, 5).flame(70, 30, 1);
    p.man(6, 36, { arm: true, hat: 'cap' });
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
  // A back room at night: under the lamp the boss takes a rival's bag of gold, and you look in at the door.
  defected: (p) => {
    p.r(0, 0, W, H, C.woodD).r(0, 0, W, 30, mix(C.woodD, C.ink));
    p.r(8, 6, 18, 14, C.night).r(8, 6, 18, 1, C.wood).r(16, 6, 1, 14, C.wood).r(8, 13, 18, 1, C.wood).dot(22, 9, C.white); // window, a star
    p.r(80, 4, 14, 30, C.fireY).r(81, 5, 12, 29, mix(C.fireY, C.fire)); // door ajar, light behind
    p.r(47, 0, 1, 8, C.ink).r(43, 8, 9, 3, C.gold).r(41, 11, 13, 2, mix(C.fireY, C.gold)); // lamp
    p.r(26, 13, 44, 20, mix(C.woodD, C.fire)).r(32, 16, 32, 14, mix(C.wood, C.fire)); // lamplight
    p.r(0, 34, W, 22, C.floor);
    p.man(30, 22, { face: 'right', hat: 'none' }).r(29, 27, 7, 5, C.coat2); // the boss, stout
    p.man(58, 22, { face: 'left', coat: C.ink });
    p.r(24, 34, 48, 5, C.wood).r(24, 34, 48, 1, C.woodL).r(27, 39, 2, 10, C.woodD).r(67, 39, 2, 10, C.woodD); // table
    p.r(43, 29, 8, 5, C.woodL).r(45, 28, 4, 1, C.woodD).r(46, 31, 2, 1, C.gold); // the bag
    for (let i = 0; i < 4; i++) p.r(36 + i * 3, 33 - (i % 2), 2, 1, C.gold); // coins
    p.r(38, 30, 3, 2, C.skin); // a hand out for it
    p.man(84, 22, { coat: C.red, face: 'left' }); // you, at the door
  },
  // A church wedding: the window glows, the guests fill the pews, the couple stand at the rail.
  wedding: (p) => {
    p.r(0, 0, W, H, C.woodD).r(0, 0, W, 26, mix(C.woodD, C.ink));
    p.r(38, 2, 20, 26, C.ink).r(46, 0, 4, 2, C.ink);
    const panes = [C.red, C.blue, C.gold, C.green];
    for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) p.r(40 + x * 4, 4 + y * 4, 3, 3, panes[(x + y * 3) % 4]!);
    p.r(0, 30, W, 26, C.floor).r(40, 30, 16, 26, C.carpet).r(36, 30, 4, 26, mix(C.floor, C.carpet)).r(56, 30, 4, 26, mix(C.carpet, C.floor));
    for (const x of [30, 64]) p.r(x, 20, 2, 8, C.white).dot(x, 18, C.fireY).dot(x + 1, 19, C.fire).r(x - 2, 28, 6, 2, C.gold);
    p.man(41, 17, { coat: C.ink, face: 'right' });
    p.r(50, 17, 5, 2, mix(C.white, C.smoke)).r(51, 19, 3, 3, C.skin).r(50, 22, 5, 4, C.white).r(48, 26, 9, 3, C.white).dot(49, 24, C.red).dot(50, 24, C.red);
    p.r(26, 29, 44, 2, C.marble).r(26, 31, 44, 1, C.marbleS);
    for (let row = 0; row < 3; row++) {
      const y = 35 + row * 7;
      p.r(0, y + 5, 36, 2, C.wood).r(60, y + 5, 36, 2, C.wood);
      for (let i = 0; i < 4; i++) p.seated(2 + i * 8, y).seated(62 + i * 8, y);
    }
  },
  // A nursery by lamplight: the cradle, the nurse, the father, and the moon in the window.
  birth: (p) => {
    p.r(0, 0, W, 42, mix(C.wood, C.woodD));
    p.r(8, 6, 22, 20, C.woodL).r(10, 8, 18, 16, C.night).r(10, 18, 18, 6, mix(C.night, C.dusk)).r(22, 10, 4, 4, C.paper).dot(13, 10, C.white).dot(16, 13, C.white);
    p.r(18, 8, 2, 16, C.woodL).r(10, 15, 18, 2, C.woodL);
    p.r(56, 2, 26, 26, mix(C.wood, C.fireY)).r(64, 6, 10, 6, C.fireY).r(66, 12, 6, 2, C.gold).r(68, 14, 2, 10, C.woodD).r(64, 24, 10, 2, C.woodD);
    p.r(0, 42, W, 14, C.floor).r(18, 46, 60, 8, mix(C.carpet, C.red));
    p.r(32, 46, 34, 2, C.woodD).r(34, 32, 3, 14, C.woodD).r(61, 32, 3, 14, C.woodD).r(36, 34, 26, 10, C.woodL).r(36, 34, 26, 1, C.woodD);
    p.r(38, 31, 22, 4, C.white).r(38, 31, 22, 1, C.skyL).r(40, 29, 4, 3, C.skin);
    p.woman(70, 24, C.blue, true);
    p.man(12, 32, { arm: true, face: 'right' });
  },
  // A great house at evening, lit in every window, with the carriage at the door.
  mansion: (p) => {
    p.bands(0, [C.night, C.dusk, C.red, C.fire], 5);
    p.r(0, 40, W, 16, C.grass).r(0, 40, W, 2, mix(C.grass, C.greenD)).r(42, 40, 12, 16, mix(C.marble, C.marbleS));
    p.r(2, 22, 14, 16, C.greenD).r(4, 20, 10, 4, mix(C.greenD, C.green)).r(8, 36, 3, 5, C.woodD);
    p.r(82, 24, 12, 14, C.greenD).r(84, 22, 8, 4, mix(C.greenD, C.green)).r(87, 36, 3, 5, C.woodD);
    p.r(26, 2, 4, 8, C.brickD).r(66, 2, 4, 8, C.brickD);
    p.r(22, 6, 52, 4, C.coat2).r(16, 10, 64, 4, C.ink).r(18, 14, 60, 26, C.brick).r(18, 14, 60, 2, C.brickD).r(18, 38, 60, 2, mix(C.brick, C.ink));
    for (const y of [18, 28]) for (const x of [22, 30, 62, 70]) p.r(x, y, 5, 6, C.fireY).r(x, y, 5, 1, C.marble).r(x + 2, y + 1, 1, 5, C.fire);
    p.r(36, 19, 26, 3, C.marble).column(38, 22, 18).column(54, 22, 18).r(44, 28, 8, 12, C.woodD).r(47, 28, 2, 12, C.wood).r(45, 24, 6, 3, C.fireY);
    p.r(60, 42, 16, 7, C.ink).r(62, 43, 5, 3, C.fireY).r(60, 49, 4, 4, C.woodD).r(72, 49, 4, 4, C.woodD).r(58, 40, 20, 2, C.ink);
    p.r(78, 42, 12, 5, C.woodD).r(88, 38, 4, 5, C.woodD).r(79, 47, 1, 5, C.woodD).r(88, 47, 1, 5, C.woodD);
  },
  // A cell in the Ludlow Street Jail, and the sheriff with his keys.
  jail: (p) => {
    p.r(0, 0, W, 44, C.grey);
    for (let y = 0; y < 44; y += 6) for (let x = (y / 6) % 2 ? -6 : 0; x < W; x += 12) p.r(x, y, 11, 5, (x + y) % 24 < 12 ? mix(C.grey, C.greyL) : C.greyL).r(x, y + 5, 12, 1, C.coat2);
    p.r(38, 6, 18, 9, C.night).dot(42, 8, C.white).dot(50, 10, C.white);
    for (let x = 40; x < 56; x += 4) p.r(x, 6, 1, 9, C.ink);
    p.r(0, 44, W, 12, C.floor).r(28, 38, 26, 4, C.woodL).r(30, 42, 2, 4, C.woodD).r(50, 42, 2, 4, C.woodD);
    p.man(40, 30, { coat: C.coat2 });
    for (let x = 2; x < W; x += 7) p.r(x, 0, 2, 50, C.ink).r(x, 0, 1, 50, C.grey);
    p.r(0, 18, W, 2, C.ink).r(0, 48, W, 2, C.ink);
    p.r(6, 26, 6, 10, mix(C.fireY, C.fire)).r(7, 24, 4, 2, C.ink);
    p.man(76, 40, { coat: C.woodD, hat: 'cap', face: 'left' }).dot(78, 46, C.gold).r(81, 46, 2, 2, C.gold).dot(82, 48, C.gold);
  },
  // A warrant posted on the wall under the gas lamp, and the sheriff come to serve it.
  warrant: (p) => {
    p.r(0, 0, W, 44, C.brick);
    for (let y = 0; y < 44; y += 4) p.r(0, y, W, 1, C.brickD);
    for (let y = 0; y < 44; y += 8) for (let x = 6; x < W; x += 12) p.r(x, y, 1, 4, C.brickD);
    p.r(0, 0, W, 44, mix(C.brick, C.night));
    p.r(32, 6, 32, 30, C.paper).r(32, 35, 32, 1, C.marbleS).r(36, 9, 24, 3, C.ink);
    p.r(36, 15, 10, 10, C.greyL).r(39, 18, 4, 4, C.skin).r(38, 15, 6, 3, C.ink).r(37, 22, 8, 3, C.coat);
    for (let y = 15; y < 32; y += 3) p.r(48, y, 12, 1, C.grey);
    p.r(36, 28, 10, 1, C.grey).r(36, 31, 8, 1, C.grey).r(54, 27, 6, 6, C.red).dot(56, 29, C.gold).dot(57, 30, C.gold);
    p.r(0, 44, W, 12, mix(C.grey, C.smokeD)).r(0, 44, W, 1, C.ink);
    p.r(4, 2, 12, 12, mix(C.night, C.fireY)).r(8, 10, 2, 34, C.ink).r(6, 6, 6, 4, C.fireY).r(5, 5, 8, 1, C.ink);
    p.man(18, 32, { coat: C.woodD, hat: 'cap', arm: true, face: 'right' }).dot(20, 38, C.gold);
    p.man(70, 32, { face: 'left' }).man(80, 33, { hat: 'cap', coat: C.coat2, face: 'left' });
  },
  // A committee room: the members on the dais, the witness at his little table, the reporters at their pencils.
  hearing: (p) => {
    p.r(0, 0, W, H, C.woodD);
    for (let x = 0; x < W; x += 12) p.r(x + 1, 2, 10, 18, mix(C.wood, C.woodD));
    p.r(4, 0, 12, 10, mix(C.woodD, C.fire)).r(80, 0, 12, 10, mix(C.woodD, C.fire)).r(9, 3, 3, 3, C.fireY).r(84, 3, 3, 3, C.fireY);
    p.r(40, 2, 16, 9, C.white);
    for (let y = 2; y < 11; y += 2) p.r(40, y, 16, 1, C.red);
    p.r(40, 2, 6, 5, C.blue);
    for (let i = 0; i < 7; i++) p.man(8 + i * 12, 12, { coat: i === 3 ? C.ink : C.coat, arm: i === 3 });
    p.r(4, 22, 88, 10, C.wood).r(4, 22, 88, 1, C.woodL).r(4, 31, 88, 1, C.woodD);
    p.r(0, 32, W, 24, C.carpet).r(0, 32, W, 2, mix(C.carpet, C.ink));
    p.seated(46, 37).r(36, 42, 24, 4, C.woodL).r(38, 46, 2, 8, C.woodD).r(56, 46, 2, 8, C.woodD).r(40, 41, 6, 1, C.paper).r(50, 41, 5, 1, C.paper);
    for (const [x, y] of [[8, 42], [18, 45], [74, 42], [84, 45]] as const) p.seated(x, y).dot(x + 5, y + 2, C.white);
  },
  // The stairs of a grand hotel at night, a shot from the shadows, a hat in the air.
  shot: (p) => {
    p.r(0, 0, W, H, C.night).r(0, 0, W, 22, mix(C.night, C.dusk));
    p.r(70, 2, 12, 12, mix(C.night, C.fireY)).r(74, 5, 4, 4, C.fireY).r(75, 9, 2, 3, C.gold);
    p.r(0, 22, W, 2, C.woodL);
    for (let x = 1; x < W; x += 4) p.r(x, 24, 1, 6, C.woodL);
    for (let k = 0; k < 6; k++) p.r(0, 30 + k * 4, W, 4, k % 2 ? C.marble : C.marbleS);
    p.r(36, 30, 24, 26, C.carpet).r(34, 30, 2, 26, mix(C.marbleS, C.carpet)).r(60, 30, 2, 26, mix(C.carpet, C.marbleS));
    p.man(4, 18, { coat: C.ink, hat: 'cap', face: 'right' }).r(9, 23, 4, 1, C.greyL);
    p.r(13, 21, 3, 3, C.fireY).dot(16, 22, C.white).dot(12, 20, C.fire).dot(16, 20, C.fire);
    p.r(46, 22, 5, 2, C.skin).r(44, 24, 9, 4, C.coat).r(42, 28, 13, 3, C.coat).r(52, 30, 2, 3, C.ink).r(44, 31, 2, 2, C.ink);
    p.r(57, 12, 3, 2, C.ink).r(56, 14, 5, 1, C.ink);
  },
  // A broker's office: the board chalked with falling prices, the ticker spilling tape, your head in your hands.
  margin: (p) => {
    p.r(0, 0, W, 40, mix(C.wood, C.woodD));
    p.r(62, 4, 30, 22, C.skyL).r(62, 4, 30, 8, mix(C.sky, C.skyL)).r(76, 4, 2, 22, C.woodD).r(62, 14, 30, 2, C.woodD);
    p.r(4, 4, 52, 22, C.greenD).r(4, 4, 52, 1, C.woodL).r(4, 26, 52, 2, C.woodL);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) p.r(8 + col * 12, 8 + row * 5, 7, 2, row === 3 ? C.red : C.white);
    p.r(47, 6, 3, 12, C.red).r(44, 17, 9, 2, C.red).r(46, 19, 5, 2, C.red).r(47, 21, 3, 1, C.red);
    p.r(0, 40, W, 16, C.floor);
    p.r(30, 34, 40, 4, C.woodL).r(32, 38, 2, 10, C.woodD).r(66, 38, 2, 10, C.woodD);
    p.r(43, 25, 10, 8, mix(C.skyL, C.white)).r(41, 32, 14, 2, C.gold).r(45, 28, 6, 4, C.gold);
    p.r(54, 33, 2, 2, C.paper).r(55, 35, 1, 13, C.paper).r(50, 48, 22, 2, C.paper).r(52, 46, 14, 2, C.paper).r(58, 44, 9, 2, C.paper);
    p.man(16, 28, { arm: true, face: 'right' });
    p.man(78, 30, { coat: C.coat2, face: 'left' }).r(78, 33, 5, 2, C.skin);
  },
  // The vault: stacks of gold, bags of coin, and you in your red coat with your arms up.
  fortune: (p) => {
    p.r(0, 0, W, H, C.grey).r(0, 0, W, 20, mix(C.grey, C.coat2));
    p.r(62, 4, 30, 30, C.greyL).r(64, 6, 26, 26, C.grey).r(66, 8, 22, 22, mix(C.grey, C.greyL)).r(75, 17, 4, 4, C.gold);
    for (const [x, y] of [[64, 6], [87, 6], [64, 29], [87, 29]] as const) p.r(x, y, 3, 3, C.ink);
    p.r(0, 46, W, 10, C.floor).r(0, 46, W, 1, C.ink);
    for (let i = 0; i < 6; i++) {
      const h = 8 + ((i * 5) % 9);
      p.r(4 + i * 7, 46 - h, 6, h, C.gold);
      for (let y = 46 - h + 1; y < 46; y += 2) p.r(4 + i * 7, y, 6, 1, C.fire);
      p.dot(5 + i * 7, 46 - h, C.white);
    }
    p.r(46, 36, 10, 10, C.woodL).r(49, 34, 4, 2, C.woodD).r(50, 38, 2, 6, C.gold).r(49, 39, 4, 1, C.gold).r(49, 42, 4, 1, C.gold);
    p.man(64, 34, { coat: C.red, arm: true, face: 'left' });
    p.dot(20, 26, C.white).dot(34, 22, C.white).dot(40, 30, C.white);
  },
  // The Tribune's list of fortunes, with your portrait in a gilt laurel at the head of it.
  richest: (p) => {
    p.r(0, 0, W, H, mix(C.woodD, C.wood));
    p.r(14, 2, 68, 52, C.paper).r(16, 4, 64, 6, C.ink).r(18, 6, 60, 2, C.gold).r(16, 12, 64, 1, C.ink);
    p.r(34, 15, 28, 22, C.gold).r(36, 17, 24, 18, C.greyL).r(43, 20, 10, 9, C.skin).r(42, 18, 12, 3, C.ink).r(40, 29, 16, 6, C.red);
    for (let k = 0; k < 7; k++) p.dot(32, 15 + k * 3, C.green).dot(31, 16 + k * 3, C.greenD).dot(63, 15 + k * 3, C.green).dot(64, 16 + k * 3, C.greenD);
    p.r(20, 40, 56, 2, C.gold);
    for (let y = 44; y < 52; y += 3) p.r(20, y, 56, 1, C.grey);
  },
};

/** One scene, drawn at whatever size its box gives it. */
export function PixelScene({ scene, label }: { scene: SceneId; label: string }): ReactNode {
  const p = new Painter();
  SCENES[scene](p);
  // Each pair of dithered colours becomes a two-pixel checkerboard pattern.
  const pairs = [...new Set(p.px.map((r) => r.c).filter((c) => c.includes('|')))];
  const fill = (c: Color) => (c.includes('|') ? `url(#dither-${scene}-${pairs.indexOf(c)})` : c);
  return (
    <svg className="pixel-scene" viewBox={`0 0 ${PIX_W} ${PIX_H}`} shapeRendering="crispEdges" role="img" aria-label={label}>
      <defs>
        {pairs.map((c, i) => {
          const [a, b] = c.split('|');
          return (
            <pattern key={c} id={`dither-${scene}-${i}`} width="2" height="2" patternUnits="userSpaceOnUse">
              <rect width="2" height="2" fill={a} />
              <rect width="1" height="1" fill={b} />
              <rect x="1" y="1" width="1" height="1" fill={b} />
            </pattern>
          );
        })}
      </defs>
      {p.px.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={fill(r.c)} />)}
    </svg>
  );
}
