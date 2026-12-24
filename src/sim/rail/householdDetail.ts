import type { RailAction, RailGameState } from './railGame';
import { MATCHES, ownedItem, saleLots } from './personal';
import { CHARITIES, PAINTINGS, TRIPS } from './spendingCatalog';

/** What a household purchase or sale was, named as the player chose it: "A Steam Launch", not "yacht · variant launch". */
export function householdDetail(before:RailGameState, after:RailGameState, action:RailAction):string|undefined {
  switch (action.type) {
    case 'buyItem': return after.personal ? ownedItem(after.personal, action.item).label : undefined;
    case 'sellItem': return saleLots(before).find(l=>l.key===action.item)?.label;
    case 'buyPainting': { const pt=PAINTINGS.find(x=>x.id===action.painting); return pt ? `${pt.artist}'s ${pt.title}` : undefined; }
    case 'trip': return TRIPS.find(t=>t.id===action.trip)?.name;
    case 'charity': return CHARITIES.find(c=>c.id===(action.level ?? 'hospital'))?.name;
    case 'marry': return MATCHES[action.match]?.label;
    default: return undefined;
  }
}
