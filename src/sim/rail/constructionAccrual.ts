import { payMix, type Project } from './building';
import type { RailGameState } from './railGame';

export interface ConstructionAccrual {
  year: number;
  month: number;
  days: number;
  /** Net treasury changes from daily construction, including aid paid when a line opens. */
  roads: Record<string, number>;
}

/** Start narrowly: ordinary new track, cash only, no insider contractors or
 * shared-terminal rentals. Paper contracts and upgrades keep their established
 * monthly bill and completion rules until their own reconciliation. */
export function dailyConstructionProject(p: Project): boolean {
  const mix = payMix(p.spec);
  return p.stage === 'building' && !p.upgrade && p.spec?.contractor !== 'shell' &&
    p.spec?.terminal !== 'share' && mix.bonds === 0 && mix.stock === 0;
}
export function constructionPilot(g: Pick<RailGameState, 'scenarioId' | 'sandbox'>): boolean {
  return g.scenarioId === 'trunk-lines-1865' && !g.sandbox;
}
export function constructionEnabled(g: RailGameState): boolean {
  return constructionPilot(g) && g.clock.phase === 'open' && !g.finished &&
    !g.clock.legacyMonth && g.clock.events !== 'legacy' && g.clock.operations !== 'legacy' &&
    g.clock.construction !== 'legacy' && (g.clock.day === 1 || !!g.constructionAccrual);
}
export const postedConstruction = (g: Pick<RailGameState, 'constructionAccrual'>, id: string) =>
  g.constructionAccrual?.roads[id] ?? 0;

/** On absorption all funds, and their monthly accounting basis, move together. */
export function mergeConstructionAccrual(g: RailGameState, buyer: string, target: string): void {
  const roads = g.constructionAccrual?.roads;
  if (!roads || !(target in roads)) return;
  roads[buyer] = (roads[buyer] ?? 0) + roads[target]!;
  delete roads[target];
}
