// The railroad network: cities joined by track that railroad companies own.
// Step 1 of the railroad empire covers the network itself; traffic, control
// and turns build on these types in later steps.

/** Track gauge. Lines of different gauge cannot swap cars, so freight is
 *  unloaded and reloaded where they meet. */
export type Gauge = 'standard' | 'broad' | 'provincial';

export interface City {
  id: string;
  name: string;
  state: string;
  lat: number;
  lon: number;
  /** Approximate population at the 1860 census (1861 for Canada). */
  population: number;
  /** A seaport or lake port where freight can move to ships. */
  port?: 'sea' | 'lake' | 'river';
  note?: string;
}

/** A stretch of track between two cities on one railroad. */
export interface Segment {
  from: string;
  to: string;
  miles: number;
  double?: boolean;
  /** Points the track bends through on the map, as [longitude, latitude]. */
  via?: [number, number][];
}

export interface Railroad {
  id: string;
  name: string;
  /** Short name for the map key and tight spaces. */
  short: string;
  gauge: Gauge;
  chartered: number;
  /** Who runs the line in 1865, in words. */
  control: string;
  /** The baron who controls it, if any; otherwise an independent board. */
  baron?: string;
  /** Approximate capital in dollars. */
  stock: number;
  bonds: number;
  segments: Segment[];
  blurb: string;
}

export interface Baron {
  id: string;
  name: string;
  born: number;
  /** The year they enter the game, if later than the start. */
  arrives?: number;
  /** Ink colour for this baron's lines on the map. */
  color: string;
  blurb: string;
}

export interface RailScenario {
  id: string;
  name: string;
  region: string;
  startYear: number;
  endYear: number;
  startingCash: number;
  cities: City[];
  railroads: Railroad[];
  barons: Baron[];
  sourceNote: string;
}

/** One leg of a route: a run of track on a single railroad. */
export interface RouteLeg {
  railroad: string;
  from: string;
  to: string;
  miles: number;
  cities: string[];
}

export interface Route {
  from: string;
  to: string;
  miles: number;
  legs: RouteLeg[];
  /** Cities where freight must be moved between cars of different gauge. */
  gaugeBreaks: string[];
  /** Cities where freight changes from one company to another. */
  interchanges: string[];
}
