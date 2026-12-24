import { worldScenario, type WorldMapSource } from './build';
import { china } from './china';
import { chinaWaters } from './chinaWaters';
import { europe } from './europe';
import { europeWaters } from './europeWaters';
import { india } from './india';
import { indiaWaters } from './indiaWaters';
import { russia } from './russia';
import { russiaWaters } from './russiaWaters';
import { southAmerica } from './southAmerica';
import { southAmericaWaters } from './southAmericaWaters';
import type { WorldWaters } from './waters';

/** The maps of the wider world, in the order the sandbox lists them. */
const MAPS: [WorldMapSource, WorldWaters][] = [
  [southAmerica, southAmericaWaters], [europe, europeWaters], [russia, russiaWaters], [india, indiaWaters], [china, chinaWaters],
];

export const WORLD_MAPS: WorldMapSource[] = MAPS.map(([m]) => m);
export const WORLD_SCENARIOS = MAPS.map(([m, w]) => worldScenario(m, w));

const SOURCES = new Map(MAPS.map(([m]) => [m.id, m]));
const WATERS = new Map(MAPS.map(([m, w]) => [m.id, w]));

/** The tables of the world map in hand, or nothing on every other map. */
export const worldMap = (scenarioId: string): WorldMapSource | undefined => SOURCES.get(scenarioId);
export const worldWaters = (scenarioId: string): WorldWaters | undefined => WATERS.get(scenarioId);
