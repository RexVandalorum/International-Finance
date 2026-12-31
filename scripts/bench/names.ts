/** Barons' and banking houses' names for the report, from the maps themselves. */
import { RAIL_SCENARIOS } from '../../src/sim/rail/railGame';
import { houseMarket } from '../../src/sim/rail/bankHouses';

export const BARON_NAMES: Record<string, string> = { player: 'the stand-in player' };
export const HOUSE_NAMES: Record<string, string> = {};
for (const s of RAIL_SCENARIOS) {
  for (const b of s.barons) BARON_NAMES[b.id] ??= b.name;
  for (const h of houseMarket(s.id).houses) { HOUSE_NAMES[h.id] ??= h.name; if (h.alias) HOUSE_NAMES[h.alias] ??= h.name; }
}
