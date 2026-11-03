/**
 * Seeded pseudo-random number generator (mulberry32).
 *
 * The simulation never calls Math.random(). Every random draw comes from
 * this generator, and its state lives in the game state, so the same seed
 * and the same player actions always produce the same game. That makes
 * saves exact, bugs reproducible, and tests deterministic.
 */
export function nextRandom(state: number): [value: number, nextState: number] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

/** A normally distributed draw (mean 0, sd 1) using Box-Muller. */
export function nextGaussian(state: number): [value: number, nextState: number] {
  const [u1, s1] = nextRandom(state);
  const [u2, s2] = nextRandom(s1);
  const value = Math.sqrt(-2 * Math.log(u1 || Number.MIN_VALUE)) * Math.cos(2 * Math.PI * u2);
  return [value, s2];
}

/**
 * A mutable wrapper for use inside a single turn. Create it from the game
 * state's rngState, draw from it, then write `rng.state` back.
 */
export class Rng {
  constructor(public state: number) {}

  next(): number {
    const [value, state] = nextRandom(this.state);
    this.state = state;
    return value;
  }

  gaussian(): number {
    const [value, state] = nextGaussian(this.state);
    this.state = state;
    return value;
  }

  chance(p: number): boolean {
    return this.next() < p;
  }

  pick<T>(items: readonly T[]): T {
    const item = items.at(Math.floor(this.next() * items.length));
    if (item === undefined) throw new Error('pick from empty list');
    return item;
  }
}
