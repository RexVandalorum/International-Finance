/** The maps the balance bench plays, and how each is set up. */
import type { NewGameOptions } from '../../src/sim/rail/player';

/** Every scenario, then the five world maps, which open as the sandbox does with its defaults. */
export const BENCH_MAPS = [
  'trunk-lines-1865', 'ny-central-1853', 'indiana-1840', 'gateway-1847', 'pacific-race-1864', 'south-1865',
  'railway-mania-1844', 'railway-interest-1848', 'germany-1844', 'japan-1881',
  'world-europe', 'world-russia', 'world-india', 'world-china', 'world-south-america',
];

/** A plain newcomer on the default difficulty, so every map starts the stand-in players alike. */
export function benchOptions(_map: string): NewGameOptions | undefined {
  return undefined;
}
