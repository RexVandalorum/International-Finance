import type { BridgeRule, River } from '../rivers';

/** What the sea and the rivers do to railroad building on one of the world maps. */
export interface WorldWaters {
  rivers: River[];
  /** The great rivers that waited for their first bridge. See BRIDGE_RULES in rivers.ts. */
  rules: Record<string, BridgeRule>;
  /** Water no track crosses, each a line drawn down the middle of it. */
  straits: { name: string; points: [number, number][] }[];
  /** Pairs of towns, near enough for one charter, with open sea on the straight line between them. */
  apart: [string, string][];
  /** The states that share a border on land. */
  neighbors: Record<string, string[]>;
}
