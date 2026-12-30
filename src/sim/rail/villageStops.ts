import { RIVERS } from './rivers';
import { pointMiles, TOWNS, townByName, type Town } from './towns';
import type { City, RailScenario, Segment } from './types';

// The roads already running when a game opens were built through the villages
// on their way, as roads were: a depot at every place with a store and a
// grain elevator. Their segments name only the stations at either end, so the
// villages the track runs by are worked out here once, from the map, and kept
// in scenarios/villageStops.ts. passedVillages.test.ts says when that file is out
// of date with the map and how to write it again.

type Pt = [number, number];

/**
 * Villages near an old road's line that the real road never ran through: it passed a few miles off,
 * across a river, or reached them only by a branch. By map, then road.
 */
const NOT_ON_LINE: Record<string, Record<string, string[]>> = {
  'japan-1881': {
    // Yawata is over the Yodo from the line, which kept to the west bank by Yamazaki.
    'jp-state': ['Yawata'],
  },
  'world-europe': {
    // The Norte went over the Guadarrama by Ávila; Segovia waited for a branch in 1884.
    'eu-norte': ['Segovia'],
    // The Rhenish line ran by Arnhem and Emmerich, leaving Nijmegen across the Waal.
    'eu-dutch-rhenish': ['Nijmegen'],
  },
  'world-russia': {
    // The Finland line kept inland by Kouvola; Kotka had its own branch later.
    'ru-finnish-state': ['Kotka'],
  },
  'trunk-lines-1865': {
    // The main line ran by Downingtown; West Chester had its own branch.
    pennsylvania: ['West Chester'],
    // Lewisburg lies over the West Branch from the Philadelphia and Erie.
    'northern-central': ['Lewisburg'],
    // Kent was on the Atlantic and Great Western, not the Cleveland and Pittsburgh.
    'cleveland-pittsburgh': ['Kent'],
    // Ogdensburg is across the St. Lawrence, in New York.
    'grand-trunk': ['Ogdensburg'],
    // The Milwaukee and Mississippi ran by Milton; Watertown was the La Crosse road's.
    'milwaukee-prairie': ['Watertown'],
  },
  'railway-mania-1844': {
    // Weedon, not Daventry, four miles off.
    'london-birmingham': ['Daventry'],
    // By Euxton; Chorley is on the Bolton and Preston, which names its own stop.
    'north-union': ['Chorley'],
    // Dudley waited for its own lines; Nantwich was on the Shrewsbury line of 1858, not the Chester one.
    'grand-junction': ['Dudley', 'Nantwich'],
    // The North Midland passed Barnsley by at Cudworth, and the Birmingham and Derby left Lichfield to the Trent Valley.
    midland: ['Barnsley', 'Lichfield'],
    // Church Fenton; Tadcaster waited for a branch, and Pontefract for the Goole line of 1848.
    'york-north-midland': ['Tadcaster', 'Pontefract'],
    // By Ashchurch; Evesham had no railway until 1852 and Tewkesbury only a branch.
    'birmingham-gloucester': ['Evesham', 'Tewkesbury'],
    // Abingdon had its branch in 1856.
    'great-western': ['Abingdon'],
    // Aberdare had a branch from 1846.
    'taff-vale': ['Aberdare'],
    // The Edinburgh and Glasgow kept north of the Monkland pits.
    'edinburgh-glasgow': ['Coatbridge'],
  },
  'railway-interest-1848': {
    'london-north-western': ['Daventry', 'Dudley', 'Nantwich', 'Chorley', 'Kettering'],
    midland: ['Evesham', 'Tewkesbury', 'Lichfield'],
    'york-north-midland': ['Tadcaster', 'Pontefract'],
    'great-western': ['Abingdon'],
    'taff-vale': ['Aberdare'],
    'edinburgh-glasgow': ['Coatbridge'],
    // Lanark and Hamilton had branches; the main line kept to the high ground.
    caledonian: ['Lanark', 'Hamilton'],
    // Dalkeith and Haddington were reached by branches.
    'north-british': ['Dalkeith', 'Haddington'],
  },
  'ny-central-1853': {
    // Peekskill is the Hudson River road's; the Harlem runs up the valley inland.
    // The Harlem runs inland by White Plains. Yonkers is the Hudson River road's and New Rochelle the New Haven's.
    harlem: ['Peekskill', 'New Rochelle', 'Yonkers'],
    // The Western comes down to Greenbush by Schodack; Castleton is the Hudson River road's.
    western: ['Castleton'],
  },
  'pacific-race-1864': {
    // The Rock Island ran by Joliet and the Burlington by Aurora and Mendota.
    'rock-island': ['Aurora'],
    cbq: ['La Salle'],
  },
  'gateway-1847': {
    // The Little Miami kept to its valley; Lebanon is up on the ridge.
    'little-miami': ['Lebanon'],
  },
  'germany-1844': {
    // By Priestewitz and Coswig; Meissen is across the Elbe.
    'leipzig-dresden': ['Meissen'],
  },
};

/** Villages the real road ran through that lie too far from its drawn line to be found. By map, then road. */
const ALSO_ON_LINE: Record<string, Record<string, string[]>> = {
  'japan-1881': {
    // Between the hills and the sea, the Kobe line stopped at Nishinomiya; the Kyoto line at Yamazaki under Tennozan.
    'jp-state': ['Nishinomiya', 'Yamazaki'],
  },
  'world-europe': {
    'eu-norte': ['Ávila', 'Medina del Campo'],
    'eu-dutch-rhenish': ['Arnhem', 'Emmerich'],
  },
  // Depots within a few miles of a city that the old roads stopped at all the same.
  'ny-central-1853': {
    'hudson-river': ['Cold Spring'],
    'rensselaer-saratoga': ['Ballston Spa'],
    'saratoga-schenectady': ['Ballston Spa'],
    'hartford-new-haven': ['Wallingford'],
    'rochester-syracuse': ['Waterloo'],
    'new-haven': ['Port Chester', 'Milford'],
  },
  'trunk-lines-1865': {
    'ny-central': ['Oneida', 'Canastota'],
    'grand-trunk': ['Prescott'],
    'kentucky-central': ['Paris'],
  },
  // British towns sit so close together that most of the villages a line ran through are near some station.
  'railway-mania-1844': {
    'london-birmingham': ['Harrow', 'Berkhamsted', 'Tring', 'Leighton Buzzard'],
    'preston-wyre': ['Kirkham'],
    'manchester-birmingham': ['Wilmslow', 'Sandbach'],
    midland: ['Belper'],
    'york-north-midland': ['Castleford'],
    'manchester-leeds': ['Brighouse'],
    'bristol-exeter': ['Wellington'],
    'south-eastern': ['Staplehurst'],
    'glasgow-greenock': ['Port Glasgow'],
    // Up the Lickey incline.
    'birmingham-gloucester': ['Bromsgrove'],
    // By Slough and Maidenhead bridge, and along the Vale of the White Horse by Didcot and Wantage Road.
    'great-western': ['Slough', 'Maidenhead', 'Didcot', 'Wantage'],
    'south-western': ['Kingston', 'Woking', 'Farnborough'],
    'eastern-counties': ['Romford', 'Brentwood', 'Harlow'],
    'edinburgh-glasgow': ['Linlithgow'],
    // Down the Garnock valley to the coast at Irvine and Troon.
    'glasgow-ayr': ['Dalry', 'Irvine', 'Troon'],
  },
  'railway-interest-1848': {
    // The Trent Valley line, Rugby to Stafford without Birmingham.
    'london-north-western': ['Harrow', 'Berkhamsted', 'Leighton Buzzard', 'Nuneaton', 'Atherstone', 'Tamworth', 'Lichfield', 'Rugeley', 'Wilmslow', 'Sandbach', 'Kenilworth'],
    'lancaster-carlisle': ['Carnforth', 'Shap'],
    'lancashire-yorkshire': ['Chorley', 'Brighouse'],
    'preston-wyre': ['Kirkham'],
    midland: ['Belper', 'Bingley', 'Bromsgrove'],
    'york-north-midland': ['Castleford', 'Driffield', 'Filey'],
    'eastern-counties': ['Romford', 'Brentwood', 'Harlow', 'Saffron Walden', 'March'],
    'south-eastern': ['Staplehurst'],
    'london-brighton': ['Havant'],
    // By Wymondham and Thetford.
    norfolk: ['Wymondham', 'Attleborough', 'Thetford', 'Brandon'],
    'eastern-union': ['Manningtree', 'Stowmarket'],
    'south-western': ['Kingston', 'Woking', 'Farnborough', 'Romsey', 'Ringwood', 'Wimborne'],
    'bristol-exeter': ['Wellington'],
    'great-western': ['Slough', 'Didcot', 'Wantage'],
    // Along the sea wall.
    'south-devon': ['Dawlish'],
    // Annandale and Beattock summit.
    caledonian: ['Lockerbie', 'Port Glasgow'],
    'edinburgh-glasgow': ['Linlithgow'],
    'glasgow-ayr': ['Dalry', 'Irvine', 'Troon'],
    // Along the coast by Dunbar.
    'north-british': ['Dunbar'],
  },
};

/** A village this close to a road's drawn line is on it. */
export const PASSED_REACH = 4;
/** A village this close to a station is the station's own, as in townsBetween. */
const STATION_SHADOW = 8;
/** A bend sharper than this, in radians, is not a line a railroad would lay; the map drops sharper ones too. */
const SHARPEST = 1.2;
/** A village the real road is known to have reached may bend it nearly as sharply as the map will draw (1.4). */
const FORCED_SHARPEST = 1.35;
/** A bend of the old line this close to a village is taken to be the village itself. */
const SNAP = 2.5;

/** The villages one stretch of an old road stops at, and the line bent through them. */
export interface PassedStops {
  stops: string[];
  via: Pt[];
}

/** For each road and each of its stretches (by `from>to`), the villages it stops at. */
export type ScenarioStops = Record<string, Record<string, PassedStops>>;

export const stretchKey = (s: { from: string; to: string }) => `${s.from}>${s.to}`;

const flat = (lat0: number) => {
  const k = Math.cos((lat0 * Math.PI) / 180) * 69;
  return (p: Pt): Pt => [p[0] * k, p[1] * 69];
};

/** Where a point lies against a line through several points: miles off it, and how far along, as a share. */
function along(p: Pt, line: Pt[], m: (p: Pt) => Pt): { off: number; at: number; foot: Pt } {
  const q = m(p);
  const pts = line.map(m);
  const lens = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i]![0], b[1] - pts[i]![1]));
  const total = lens.reduce((s, l) => s + l, 0) || 1;
  let best = { off: Infinity, at: 0, foot: p };
  let run = 0;
  for (let i = 0; i < lens.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const off = Math.hypot(q[0] - (a[0] + dx * t), q[1] - (a[1] + dy * t));
    if (off < best.off) {
      const la = line[i]!, lb = line[i + 1]!;
      best = { off, at: (run + lens[i]! * t) / total, foot: [la[0] + (lb[0] - la[0]) * t, la[1] + (lb[1] - la[1]) * t] };
    }
    run += lens[i]!;
  }
  return best;
}

function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const side = (p: Pt, q: Pt, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
}

/** Whether a river runs between two points, bank or no bank. */
function acrossRiver(a: Pt, b: Pt): boolean {
  return RIVERS.some((r) => {
    if (r.bridge === 0) return false;
    let n = 0;
    for (let i = 1; i < r.points.length; i++) if (crosses(a, b, r.points[i - 1]!, r.points[i]!)) n++;
    return n % 2 === 1;
  });
}

/** The sharpest turn a line makes at any of its bends, in radians. */
function sharpest(line: Pt[], m: (p: Pt) => Pt): number {
  const pts = line.map(m);
  let worst = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1]!, b = pts[i]!, c = pts[i + 1]!;
    const u = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const v = Math.atan2(c[1] - b[1], c[0] - b[0]);
    let d = Math.abs(v - u);
    if (d > Math.PI) d = 2 * Math.PI - d;
    worst = Math.max(worst, d);
  }
  return worst;
}

/**
 * The villages each stretch of a scenario's opening roads runs by, with the line bent through them.
 * Call with the scenario's era entered, so TOWNS holds its villages. Stretches that list their own
 * stops are left as they are written.
 */
export function deriveVillageStops(scenario: Pick<RailScenario, 'id' | 'railroads' | 'cities'>, towns: readonly Town[] = TOWNS): ScenarioStops {
  const cities = new Map<string, City>(scenario.cities.map((c) => [c.id, c]));
  const stations: Pt[] = scenario.cities.map((c) => [c.lon, c.lat]);
  const out: ScenarioStops = {};
  for (const road of scenario.railroads) {
    const not = NOT_ON_LINE[scenario.id]?.[road.id] ?? [];
    const also = ALSO_ON_LINE[scenario.id]?.[road.id] ?? [];
    type Hit = { town: Town; seg: Segment; off: number; at: number };
    const best = new Map<Town, Hit>();
    for (const seg of road.segments) {
      if (seg.stops?.length) continue;
      const a = cities.get(seg.from), b = cities.get(seg.to);
      if (!a || !b) continue;
      const line: Pt[] = [seg.junction?.at ?? [a.lon, a.lat], ...(seg.via ?? []), [b.lon, b.lat]];
      const lat0 = (line[0]![1] + line[line.length - 1]![1]) / 2;
      const m = flat(lat0);
      const miles = (p: Pt, q: Pt) => { const x = m(p), y = m(q); return Math.hypot(x[0] - y[0], x[1] - y[1]); };
      for (const town of towns) {
        if (not.includes(town.name)) continue;
        const { off, at, foot } = along(town.at, line, m);
        if (at < 0.03 || at > 0.97) continue;
        if (!also.includes(town.name)) {
          if (off > PASSED_REACH) continue;
          if (stations.some((s) => miles(s, town.at) < STATION_SHADOW)) continue;
          // A village across a river from the track is not on it.
          if (off > 0.5 && acrossRiver(foot, town.at)) continue;
        } else if (off > 2 * STATION_SHADOW) continue;
        const had = best.get(town);
        if (!had || off < had.off) best.set(town, { town, seg, off, at });
      }
    }
    for (const seg of road.segments) {
      const mine = [...best.values()].filter((h) => h.seg === seg).sort((p, q) => p.off - q.off);
      if (!mine.length) continue;
      const a = cities.get(seg.from)!, b = cities.get(seg.to)!;
      const start: Pt = seg.junction?.at ?? [a.lon, a.lat];
      const end: Pt = [b.lon, b.lat];
      const old: Pt[] = seg.via ?? [];
      const oldLine: Pt[] = [start, ...old, end];
      const m = flat((start[1] + end[1]) / 2);
      const miles = (p: Pt, q: Pt) => { const x = m(p), y = m(q); return Math.hypot(x[0] - y[0], x[1] - y[1]); };
      const oldAt = old.map((p) => along(p, oldLine, m).at);
      // Take the villages nearest the line first, and leave any that would bend it too sharply.
      const taken: Hit[] = [];
      const lineWith = (hits: Hit[]): Pt[] => {
        const bends = [
          ...old.map((p, i) => ({ p, at: oldAt[i]! })).filter(({ p }) => !hits.some((h) => miles(p, h.town.at) < SNAP)),
          ...hits.map((h) => ({ p: h.town.at, at: h.at })),
        ].sort((x, y) => x.at - y.at);
        return bends.map((x) => x.p);
      };
      for (const h of mine) {
        const tryLine = lineWith([...taken, h]);
        const limit = also.includes(h.town.name) ? FORCED_SHARPEST : SHARPEST;
        if (sharpest([start, ...tryLine, end], m) > Math.max(limit, sharpest(oldLine, m))) continue;
        taken.push(h);
      }
      if (!taken.length) continue;
      taken.sort((x, y) => x.at - y.at);
      (out[road.id] ??= {})[stretchKey(seg)] = { stops: taken.map((h) => h.town.name), via: lineWith(taken) };
    }
  }
  return out;
}

/**
 * Stations an old road ran through that its stretch, written from end to end, passes by. By map,
 * road and stretch (from>to). The stretch is broken at each, as the trunk line wars do with throughTowns.
 */
const THROUGH_STATIONS: Record<string, Record<string, Record<string, string[]>>> = {
  'ny-central-1853': {
    cpa: { 'erie>cleveland': ['ashtabula', 'painesville'] },
    'hartford-new-haven': { 'new-haven>hartford': ['meriden'] },
    'new-haven': { 'new-york>new-haven': ['stamford', 'bridgeport'] },
  },
  'indiana-1840': {
    'erie-kalamazoo': { 'toledo>adrian': ['blissfield'] },
  },
  'railway-mania-1844': {
    'london-birmingham': { 'london>rugby': ['watford'] },
    'grand-junction': { 'birmingham>wolverhampton': ['walsall'], 'crewe>newton': ['warrington'] },
    midland: { 'derby>leicester': ['loughborough'], 'derby>birmingham': ['burton'], 'sheffield>normanton': ['rotherham'] },
    'manchester-leeds': { 'halifax>wakefield': ['dewsbury'] },
    'bristol-exeter': { 'bristol>taunton': ['bridgwater'] },
    'london-brighton': { 'london>redhill': ['croydon'] },
  },
  'railway-interest-1848': {
    'london-north-western': { 'london>wolverton': ['watford'], 'birmingham>wolverhampton': ['walsall'], 'northampton>peterborough': ['wellingborough'] },
    midland: { 'derby>leicester': ['loughborough'], 'sheffield>normanton': ['rotherham'], 'bradford>skipton': ['keighley'] },
    'lancaster-carlisle': { 'kendal>carlisle': ['penrith'] },
    'lancashire-yorkshire': { 'halifax>wakefield': ['dewsbury'], 'huddersfield>wakefield': ['dewsbury'] },
    'york-north-midland': { 'hull>bridlington': ['beverley'] },
    'great-western': { 'london>reading': ['maidenhead'], 'swindon>gloucester': ['stroud'] },
    'bristol-exeter': { 'bristol>taunton': ['bridgwater'] },
    'london-brighton': { 'london>redhill': ['croydon'] },
    'whitehaven-junction': { 'whitehaven>maryport': ['workington'] },
  },
};

/** A scenario's roads with each stretch broken at the stations it ran through. The pieces remember the stretch they came from, for saves made before. */
export function withThroughStations<T extends Pick<RailScenario, 'id' | 'railroads' | 'cities'>>(scenario: T): T {
  const mine = THROUGH_STATIONS[scenario.id];
  if (!mine) return scenario;
  const at = new Map<string, Pt>(scenario.cities.map((c) => [c.id, [c.lon, c.lat]]));
  return {
    ...scenario,
    railroads: scenario.railroads.map((r) => {
      const by = mine[r.id];
      if (!by) return r;
      return { ...r, segments: r.segments.flatMap((seg): Segment[] => {
        const ids = by[stretchKey(seg)];
        if (!ids || seg.via?.length || seg.junction) return [seg];
        const a = at.get(seg.from)!, b = at.get(seg.to)!;
        const m = flat((a[1] + b[1]) / 2);
        const stops = ids.map((id) => ({ id, at: along(at.get(id)!, [a, b], m).at })).sort((x, y) => x.at - y.at);
        const marks = [{ id: seg.from, at: 0 }, ...stops, { id: seg.to, at: 1 }];
        const out: Segment[] = [];
        let left = seg.miles;
        for (let i = 1; i < marks.length; i++) {
          const last = i === marks.length - 1;
          const miles = last ? Math.max(1, left) : Math.max(1, Math.round(seg.miles * (marks[i]!.at - marks[i - 1]!.at)));
          left -= miles;
          out.push({ ...seg, from: marks[i - 1]!.id, to: marks[i]!.id, miles, whole: [...(seg.whole ?? []), [seg.from, seg.to]] });
        }
        return out;
      }) };
    }),
  };
}

/** A scenario's roads with their stretches stopping at the villages written for them. */
export function withVillageStops<T extends Pick<RailScenario, 'railroads'>>(scenario: T, stops: ScenarioStops | undefined): T {
  if (!stops) return scenario;
  return {
    ...scenario,
    railroads: scenario.railroads.map((r) => {
      const mine = stops[r.id];
      if (!mine) return r;
      return { ...r, segments: r.segments.map((s) => {
        const add = mine[stretchKey(s)];
        return add && !s.stops?.length ? { ...s, stops: [...add.stops], via: add.via.map((p) => [p[0], p[1]] as Pt) } : s;
      }) };
    }),
  };
}

/** A village grown into a town in this game: a new station, with the id it goes by. */
export interface RisenPlace {
  id: string;
  name: string;
  at: Pt;
}

/** Where a stop of a stretch lies: its bend in the line if it has one, or the village of that name nearest the line. */
function stopSpot(name: string, via: Pt[], ends: [Pt, Pt]): Pt | undefined {
  const t = townByName(name, ends);
  if (!t) return undefined;
  return via.find((p) => Math.abs(p[0] - t.at[0]) < 0.02 && Math.abs(p[1] - t.at[1]) < 0.02) ?? t.at;
}

/** Whether a stretch stops at the place where this village stood, and not at a namesake elsewhere. */
function stopsAtRisen(seg: Segment, r: RisenPlace, ends: [Pt, Pt]): boolean {
  if (!seg.stops?.includes(r.name)) return false;
  if ((seg.via ?? []).some((p) => Math.abs(p[0] - r.at[0]) < 0.02 && Math.abs(p[1] - r.at[1]) < 0.02)) return true;
  const spot = stopSpot(r.name, seg.via ?? [], ends);
  return !!spot && pointMiles(spot, r.at) < 2;
}

/**
 * The map's own roads, broken at the villages on them that have grown into towns in this game, as
 * promotion.ts breaks lines built in the game: the town is a station now, with a division either
 * side. The pieces remember the stretches they came from, so work done and bridges recorded on the
 * old stretch carry over. The same array when nothing is broken.
 */
export function splitAtRisen(segments: Segment[], risen: readonly RisenPlace[], at: (id: string) => Pt | undefined): Segment[] {
  if (!risen.length) return segments;
  let changed = false;
  const out: Segment[] = [];
  const work = [...segments];
  while (work.length) {
    const seg = work.shift()!;
    const a = seg.junction?.at ?? at(seg.from), b = at(seg.to);
    const r = a && b && !seg.junction ? risen.find((x) => x.id !== seg.from && x.id !== seg.to && stopsAtRisen(seg, x, [a, b])) : undefined;
    if (!r || !a || !b) { out.push(seg); continue; }
    changed = true;
    const via = seg.via ?? [];
    const line: Pt[] = [a, ...via, b];
    const m = flat((a[1] + b[1]) / 2);
    const cut = along(r.at, line, m).at;
    const share = Math.min(0.95, Math.max(0.05, cut));
    // Bends and stops fall to the side of the new station they lie on; the town's own bend goes.
    const near = (p: Pt) => Math.abs(p[0] - r.at[0]) < 0.02 && Math.abs(p[1] - r.at[1]) < 0.02;
    const viaAt = via.map((p) => ({ p, at: along(p, line, m).at })).filter(({ p }) => !near(p));
    const stopsAt = (seg.stops ?? []).filter((n) => n !== r.name).map((n) => ({ n, at: along(stopSpot(n, via, [a, b]) ?? a, line, m).at }));
    const miles1 = Math.max(1, Math.round(seg.miles * share));
    const hamlets1 = Math.round((seg.hamlets ?? 0) * share);
    const whole: [string, string][] = [...(seg.whole ?? []), [seg.from, seg.to]];
    const piece = (from: string, to: string, miles: number, side: (x: number) => boolean, hamlets: number): Segment => {
      const { via: _v, stops: _s, hamlets: _h, ...rest } = seg;
      const v = viaAt.filter((x) => side(x.at)).map((x) => x.p);
      const st = stopsAt.filter((x) => side(x.at)).map((x) => x.n);
      return { ...rest, from, to, miles, whole, ...(v.length ? { via: v } : {}), ...(st.length ? { stops: st } : {}), ...(hamlets ? { hamlets } : {}) };
    };
    // Each half may pass another village that has risen.
    work.unshift(piece(seg.from, r.id, miles1, (x) => x < cut, hamlets1), piece(r.id, seg.to, Math.max(1, seg.miles - miles1), (x) => x >= cut, (seg.hamlets ?? 0) - hamlets1));
  }
  return changed ? out : segments;
}
