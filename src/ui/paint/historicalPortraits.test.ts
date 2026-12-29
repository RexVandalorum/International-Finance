import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BaronPortrait, baronSitter, historicalBaronPainting, unresolvedBaronIdentity } from './BaronPortrait';
import { PlayerPortrait } from './PlayerPortrait';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { RAIL_SCENARIOS } from '../../sim/rail/railGame';

const TRUNK = 'trunk-lines-1865';
const ids = ['vanderbilt','richmond','drew','thomson','garrett','lockwood','forbes','gould','fisk','scott','wh-vanderbilt'];
describe('P5C1 historical paintings', () => {
  it('resolves every approved pilot portrait by exact identity and campaign', () => {
    const assets = ids.map(id => historicalBaronPainting(id, TRUNK));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(11);
    expect(historicalBaronPainting('unlisted', TRUNK)).toBeUndefined();
    expect(historicalBaronPainting('gould')).toBeUndefined();
    expect(historicalBaronPainting('thomson', 'gateway-1847')).toBeDefined();
    expect(historicalBaronPainting('thomson', 'gateway-1847')).not.toBe(historicalBaronPainting('thomson', TRUNK));
    expect(historicalBaronPainting('forbes', 'railway-interest-1848')).not.toBe(historicalBaronPainting('forbes', TRUNK));
  });
  it('renders the new painting at picker, officer and mounted card sizes', () => {
    for (const size of [28, 30, 32, 50, 84, 110]) {
      const html = renderToStaticMarkup(createElement(BaronPortrait, { id: 'vanderbilt', scenarioId: TRUNK, size, mount: size >= 84, label: 'Cornelius Vanderbilt' }));
      expect(html).toContain(historicalBaronPainting('vanderbilt', TRUNK)!);
      expect(html).not.toContain('.jpg');
      expect(html).not.toContain('grayscale');
      expect(html).toContain('Cornelius Vanderbilt');
    }
    expect(renderToStaticMarkup(createElement(BaronPortrait, { id: 'lockwood', scenarioId: TRUNK }))).toContain(historicalBaronPainting('lockwood', TRUNK)!);
  });
  it('gives a painted stand-in, never an old photograph, outside the painted campaigns and for an ambiguous Forbes', () => {
    for (const scenarioId of ['railway-mania-1844', undefined]) {
      expect(unresolvedBaronIdentity('forbes', scenarioId)).toBe(true);
      const html = renderToStaticMarkup(createElement(BaronPortrait, { id: 'forbes', scenarioId, label: 'James Staats Forbes' }));
      expect(html).not.toContain(historicalBaronPainting('forbes', TRUNK)!);
      expect(html).not.toContain('.jpg');
      expect(html).toContain('painted-portrait-sitter');
    }
    for (const [id, scenarioId] of [['forbes', 'japan-1881'], ['vanderbilt', 'south-1865']] as const) {
      const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId, label: 'Some Baron' }));
      expect(html).not.toContain(historicalBaronPainting(id, TRUNK)!);
      expect(html).toContain('painted-portrait-sitter');
    }
    // A man with his own painting needs no stand-in, so no plunger is kept from that face.
    expect(baronSitter('vanderbilt', TRUNK)).toBeUndefined();
  });
  it('threads the historical identity into the player face without touching custom designs', () => {
    const markup = renderToStaticMarkup(createElement(PlayerPortrait, { me: { baron: 'vanderbilt', name: 'Cornelius Vanderbilt', portrait: DEFAULT_PORTRAIT }, scenarioId: TRUNK, size: 30 }));
    expect(markup).toContain(historicalBaronPainting('vanderbilt', TRUNK)!);
    const me = { name: 'Custom', portrait: {...DEFAULT_PORTRAIT, photo: { src: 'data:image/png;base64,abc', zoom: 1, x: 0, y: 0 } } };
    const custom = renderToStaticMarkup(createElement(PlayerPortrait, { me, scenarioId: TRUNK, size: 30 }));
    expect(custom).toContain('data:image/png;base64,abc');
  });
});

describe('P5C8 approved Railway Interest paintings', () => {
  const campaign = 'railway-interest-1848';
  const approved = ["allerton","allport","dutton","ellis","gooch","leeman","mangles","saunders","stirling","thompson","watkin"];
  it('resolves the Batch 2 pilot portraits only in Railway Interest', () => {
    const assets = approved.map(id => historicalBaronPainting(id, campaign));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(approved.length);
    for (const id of approved) {
      expect(historicalBaronPainting(id)).toBeUndefined();
      expect(historicalBaronPainting(id, 'railway-mania-1844')).toBeUndefined();
      expect(historicalBaronPainting(id, 'japan-1881')).toBeUndefined();
      expect(baronSitter(id, campaign)).toBeUndefined();
      expect(renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: campaign, size: 32 }))).toContain(historicalBaronPainting(id, campaign)!);
    }
    expect(historicalBaronPainting('unlisted', campaign)).toBeUndefined();
  });
});

describe('P5C9 distinct Forbes portraits', () => {
  const british = 'railway-interest-1848';
  it('distinguishes John M. Forbes and James S. Forbes while retaining the simulation ID', () => {
    const john = historicalBaronPainting('forbes', TRUNK);
    const james = historicalBaronPainting('forbes', british);
    expect(john).toBeDefined();
    expect(james).toBeDefined();
    expect(james).not.toBe(john);
    expect(unresolvedBaronIdentity('forbes', british)).toBe(false);
    expect(unresolvedBaronIdentity('forbes', TRUNK)).toBe(false);
    expect(baronSitter('forbes', british)).toBeUndefined();
    for (const scenario of [undefined, 'railway-mania-1844', 'japan-1881', 'germany-1844']) {
      expect(historicalBaronPainting('forbes', scenario)).toBeUndefined();
    }
    const younger = historicalBaronPainting('forbes', 'gateway-1847');
    expect(younger).toBeDefined();
    expect(younger).not.toBe(john);
    expect(younger).not.toBe(james);
    expect(historicalBaronPainting('forbes', 'indiana-1840')).toBe(younger);
    expect(historicalBaronPainting('forbes', 'pacific-race-1864')).toBe(john);
    // The art alias cannot be used as a simulated baron ID.
    expect(historicalBaronPainting('forbes-js', british)).toBeUndefined();
  });
  it('uses the correct painting on mounted, compact and player portraits', () => {
    for (const [scenarioId, label] of [[TRUNK, 'John M. Forbes'], [british, 'James S. Forbes']] as const) {
      const asset = historicalBaronPainting('forbes', scenarioId)!;
      for (const size of [28, 32, 84, 110]) {
        const markup = renderToStaticMarkup(createElement(BaronPortrait, { id: 'forbes', scenarioId, size, label }));
        expect(markup).toContain(asset);
        expect(markup).toContain(label);
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { me: { baron: 'forbes', name: label, portrait: DEFAULT_PORTRAIT }, scenarioId, size: 30 }))).toContain(asset);
    }
  });
});

const JAPAN = 'japan-1881';
const japanIds = ['shibusawa', 'iwasaki', 'yasuda', 'fujita', 'matsumoto'];
describe('P5C2 approved Meiji Japan paintings', () => {
  it('resolves the five pilot Japanese baron identities in their campaign', () => {
    const assets = japanIds.map(id => historicalBaronPainting(id, JAPAN));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(5);
    expect(new Set([...assets, ...ids.map(id => historicalBaronPainting(id, TRUNK))]).size).toBe(16);
    for (const id of japanIds) {
      for (const scenario of [undefined, TRUNK, 'gateway-1847', 'constructor']) {
        expect(historicalBaronPainting(id, scenario)).toBeUndefined();
      }
    }
    for (const id of [...ids, 'toho', 'unlisted']) {
      expect(historicalBaronPainting(id, JAPAN)).toBeUndefined();
    }
  });
  it('renders every approved portrait at historical picker, biography, personal and officer sizes', () => {
    for (const id of japanIds) {
      for (const size of [28, 30, 32, 50, 84, 110]) {
        const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: JAPAN, size, mount: size >= 84, label: id }));
        expect(html).toContain(historicalBaronPainting(id, JAPAN)!);
        expect(html).toContain(`alt="${id}"`);
        expect(html).not.toContain('grayscale');
      }
      const html = renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId: JAPAN, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }));
      expect(html).toContain(historicalBaronPainting(id, JAPAN)!);
    }
  });
  it('preserves stock fallback for other Japanese figures, missing context, and custom portraits', () => {
    const unapproved = { id: 'unlisted', size: 32 };
    expect(historicalBaronPainting(unapproved.id, JAPAN)).toBeUndefined();
    expect(baronSitter(unapproved.id, JAPAN)?.painted).toBeDefined();
    expect(renderToStaticMarkup(createElement(BaronPortrait, { ...unapproved, scenarioId: JAPAN }))).toContain('painted-portrait-sitter');
    for (const id of japanIds) {
      const legacy = renderToStaticMarkup(createElement(BaronPortrait, { id, size: 32 }));
      expect(legacy).not.toContain(historicalBaronPainting(id, JAPAN)!);
      expect(legacy).toBe(renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: TRUNK, size: 32 })));
    }
    const me = { name: 'Custom', portrait: { ...DEFAULT_PORTRAIT, photo: { src: 'data:image/png;base64,abc', zoom: 1, x: 0, y: 0 } } };
    expect(renderToStaticMarkup(createElement(PlayerPortrait, { me, scenarioId: JAPAN, size: 30 }))).toContain('data:image/png;base64,abc');
  });
});

const GERMANY = 'germany-1844';
const germanyIds = ['borsig', 'hansemann', 'harkort', 'mevissen'];
describe('P5C3 approved German historical paintings', () => {
  it('keeps all 20 approved paintings distinct and campaign-scoped', () => {
    const assets = germanyIds.map(id => historicalBaronPainting(id, GERMANY));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(4);
    expect(new Set([...assets, ...ids.map(id => historicalBaronPainting(id, TRUNK)), ...japanIds.map(id => historicalBaronPainting(id, JAPAN))]).size).toBe(20);
    for (const id of germanyIds) {
      for (const scenario of [undefined, JAPAN, TRUNK, 'railway-mania-1844', 'constructor']) {
        expect(historicalBaronPainting(id, scenario)).toBeUndefined();
      }
    }
    for (const id of [...ids, ...japanIds, 'unlisted']) {
      expect(historicalBaronPainting(id, GERMANY)).toBeUndefined();
    }
  });
  it('renders each German portrait in picker, biography, personal and player officer sizes', () => {
    for (const id of germanyIds) {
      for (const size of [28, 30, 32, 50, 84, 110]) {
        const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: GERMANY, size, mount: size >= 84, label: id }));
        expect(html).toContain(historicalBaronPainting(id, GERMANY)!);
        expect(html).toContain(`alt="${id}"`);
        expect(html).not.toContain('grayscale');
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId: GERMANY, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 })))
        .toContain(historicalBaronPainting(id, GERMANY)!);
    }
  });
  it('preserves legacy faces for unapproved figures and custom players', () => {
    const unapproved = { id: 'unlisted', size: 32 };
    expect(historicalBaronPainting(unapproved.id, GERMANY)).toBeUndefined();
    expect(baronSitter(unapproved.id, GERMANY)?.painted).toBeDefined();
    expect(renderToStaticMarkup(createElement(BaronPortrait, { ...unapproved, scenarioId: GERMANY }))).toContain('painted-portrait-sitter');
    for (const id of germanyIds) {
      const legacy = renderToStaticMarkup(createElement(BaronPortrait, { id, size: 32 }));
      expect(legacy).not.toContain(historicalBaronPainting(id, GERMANY)!);
      expect(legacy).toBe(renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: TRUNK, size: 32 })));
    }
    const me = { name: 'Custom', portrait: { ...DEFAULT_PORTRAIT, photo: { src: 'data:image/png;base64,abc', zoom: 1, x: 0, y: 0 } } };
    expect(renderToStaticMarkup(createElement(PlayerPortrait, { me, scenarioId: GERMANY, size: 30 }))).toContain('data:image/png;base64,abc');
  });
});

const BRITAIN = 'railway-mania-1844';
const britainIds = ['hudson', 'glyn', 'pease', 'peto', 'moss'];
describe('P5C4 approved British Railway Mania paintings', () => {
  it('resolves 25 distinct approved historical identities only in their approved campaigns', () => {
    const groups = [[TRUNK, ids], [JAPAN, japanIds], [GERMANY, germanyIds], [BRITAIN, britainIds]] as const;
    const assets = groups.flatMap(([scenario, group]) => group.map(id => historicalBaronPainting(id, scenario)));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(25);
    for (const [scenario, group] of groups) {
      for (const id of group) {
        expect(historicalBaronPainting(id)).toBeUndefined();
        for (const [other] of groups) if (other !== scenario) expect(historicalBaronPainting(id, other)).toBeUndefined();
      }
    }
    for (const id of britainIds) {
      if (['hudson', 'pease', 'peto'].includes(id)) {
        expect(historicalBaronPainting(id, 'railway-interest-1848')).toBe(historicalBaronPainting(id, BRITAIN));
      } else expect(historicalBaronPainting(id, 'railway-interest-1848')).toBeUndefined();
    }
    for (const id of ['forbes', 'unlisted']) expect(historicalBaronPainting(id, BRITAIN)).toBeUndefined();
  });
  it('renders each British painting at all established sizes and as a historical player', () => {
    for (const id of britainIds) {
      for (const size of [28, 30, 32, 50, 84, 110]) {
        const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: BRITAIN, size, mount: size >= 84, label: id }));
        expect(html).toContain(historicalBaronPainting(id, BRITAIN)!);
        expect(html).toContain(`alt="${id}"`);
        expect(html).not.toContain('grayscale');
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId: BRITAIN, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }))).toContain(historicalBaronPainting(id, BRITAIN)!);
    }
  });
  it('preserves current fallback markup for unapproved figures and custom photos', () => {
    const props = { id: 'unlisted', label: 'Unknown Baron', size: 32 };
    expect(historicalBaronPainting(props.id, BRITAIN)).toBeUndefined();
    expect(renderToStaticMarkup(createElement(BaronPortrait, { ...props, scenarioId: BRITAIN }))).toContain('painted-portrait-sitter');
    const me = { name: 'Custom', portrait: { ...DEFAULT_PORTRAIT, photo: { src: 'data:image/png;base64,abc', zoom: 1, x: 0, y: 0 } } };
    expect(renderToStaticMarkup(createElement(PlayerPortrait, { me, scenarioId: BRITAIN, size: 30 }))).toContain('data:image/png;base64,abc');
  });
});

const americanEntries = [["corning","ny-central-1853"],["ogden","gateway-1847"],["huntington","pacific-race-1864"],["mahone","south-1865"]] as const;
describe('P5C5 approved American campaign-entry portraits', () => {
  it('resolves four distinct paintings only in their approved campaigns', () => {
    const assets = americanEntries.map(([id, scenario]) => historicalBaronPainting(id, scenario));
    expect(assets.every(Boolean)).toBe(true);
    const previous = [[TRUNK, ids], [JAPAN, japanIds], [GERMANY, germanyIds], [BRITAIN, britainIds]] as const;
    expect(new Set([...assets, ...previous.flatMap(([scenario, group]) => group.map(id => historicalBaronPainting(id, scenario)))]).size).toBe(29);
    for (const [id, scenario] of americanEntries) {
      expect(historicalBaronPainting(id)).toBeUndefined();
      expect(baronSitter(id, scenario)).toBeUndefined();
      for (const [, other] of americanEntries) if (other !== scenario) {
        const variant = (id === 'corning' && other === 'gateway-1847') || (id === 'ogden' && other === 'pacific-race-1864');
        if (variant) {
          expect(historicalBaronPainting(id, other)).toBeDefined();
          expect(historicalBaronPainting(id, other)).not.toBe(historicalBaronPainting(id, scenario));
        } else if (id === 'huntington' && other === 'south-1865') {
          expect(historicalBaronPainting(id, other)).toBe(historicalBaronPainting(id, scenario));
        } else expect(historicalBaronPainting(id, other)).toBeUndefined();
      }
      expect(historicalBaronPainting(id, TRUNK)).toBeUndefined();
    }
    expect(baronSitter('corning', 'gateway-1847')).toBeUndefined();
    expect(baronSitter('ogden', 'pacific-race-1864')).toBeUndefined();
    expect(baronSitter('huntington', 'south-1865')).toBeUndefined();
  });
  it('renders each approved portrait for barons and historical players without altering custom portraits', () => {
    for (const [id, scenarioId] of americanEntries) {
      for (const size of [28, 30, 32, 50, 84, 110]) {
        const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId, size, label: id, mount: size >= 84 }));
        expect(html).toContain(historicalBaronPainting(id, scenarioId)!);
        expect(html).toContain(`alt="${id}"`);
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }))).toContain(historicalBaronPainting(id, scenarioId)!);
      const me = { name: 'Custom', portrait: { ...DEFAULT_PORTRAIT, photo: { src: 'data:image/png;base64,abc', zoom: 1, x: 0, y: 0 } } };
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { me, scenarioId, size: 30 }))).toContain('data:image/png;base64,abc');
    }
  });
});

const nextAmericanEntries = [['durant', 'pacific-race-1864'], ['joy', 'pacific-race-1864'], ['blair', 'pacific-race-1864'], ['guthrie', 'south-1865']] as const;
describe('P5C6 additional approved American paintings', () => {
  it('maps only approved campaign-entry likenesses and retains stand-ins elsewhere', () => {
    const entries = [...americanEntries, ...nextAmericanEntries];
    const assets = entries.map(([id, scenario]) => historicalBaronPainting(id, scenario));
    const prior = [[TRUNK, ids], [JAPAN, japanIds], [GERMANY, germanyIds], [BRITAIN, britainIds]] as const;
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set([...assets, ...prior.flatMap(([scenario, group]) => group.map(id => historicalBaronPainting(id, scenario)))]).size).toBe(33);
    for (const [id, scenario] of nextAmericanEntries) {
      expect(historicalBaronPainting(id)).toBeUndefined();
      expect(historicalBaronPainting(id, TRUNK)).toBeUndefined();
      if (id === 'guthrie') {
        expect(historicalBaronPainting(id, 'indiana-1840')).toBeDefined();
        expect(historicalBaronPainting(id, 'indiana-1840')).not.toBe(historicalBaronPainting(id, scenario));
      } else expect(historicalBaronPainting(id, 'indiana-1840')).toBeUndefined();
      expect(baronSitter(id, scenario)).toBeUndefined();
    }
    expect(baronSitter('guthrie', 'indiana-1840')).toBeUndefined();
  });
  it('renders the four approved new paintings at historical and player portrait sizes', () => {
    for (const [id, scenarioId] of nextAmericanEntries) {
      for (const size of [28, 30, 32, 50, 84, 110]) {
        const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId, size, label: id, mount: size >= 84 }));
        expect(html).toContain(historicalBaronPainting(id, scenarioId)!);
        expect(html).toContain(`alt="${id}"`);
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }))).toContain(historicalBaronPainting(id, scenarioId)!);
    }
  });
});

const batchOneEntries = {
  "indiana-1840": [
    "fowler",
    "hartpence",
    "lanier",
    "litchfield",
    "brooks",
    "smith"
  ],
  "gateway-1847": [
    "lanier",
    "litchfield",
    "brooks",
    "smith"
  ],
  "ny-central-1853": [
    "sage",
    "schuyler"
  ],
  "pacific-race-1864": [
    "hallett",
    "mitchell",
    "perry",
    "pomeroy",
    "tracy"
  ],
  "south-1865": [
    "flagler",
    "inman",
    "kimball",
    "milton-smith",
    "morgan",
    "stanton",
    "swepson"
  ],
  "railway-mania-1844": [
    "denison"
  ],
  "railway-interest-1848": [
    "yerkes",
    "denison",
    "brassey"
  ]
} as const;
describe('P5C7 owner-approved dedicated portraits and stand-ins', () => {
  it('resolves 23 distinct dedicated assets only in the approved campaign entries', () => {
    const pairs = Object.entries(batchOneEntries).flatMap(([scenario, group]) => group.map(id => [id, scenario] as const));
    const assets = pairs.map(([id, scenario]) => historicalBaronPainting(id, scenario));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(23);
    const scenarios = Object.keys(batchOneEntries);
    for (const [id, scenario] of pairs) {
      expect(historicalBaronPainting(id)).toBeUndefined();
      expect(baronSitter(id, scenario)).toBeUndefined();
      expect(historicalBaronPainting(id, JAPAN)).toBeUndefined();
      expect(historicalBaronPainting(id, TRUNK)).toBeUndefined();
      for (const other of scenarios) {
        const approved = pairs.some(([key, entry]) => key === id && entry === other);
        expect(Boolean(historicalBaronPainting(id, other))).toBe(approved);
      }
    }
  });
  it('renders the approved paintings and preserves custom portraits', () => {
    for (const [scenarioId, group] of Object.entries(batchOneEntries)) for (const id of group) {
      const asset = historicalBaronPainting(id, scenarioId)!;
      for (const size of [28, 32, 84, 110]) {
        expect(renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId, size, label: id }))).toContain(asset);
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }))).toContain(asset);
    }
  });
});

const finalBatch = {
  'germany-1844': ['adolph', 'gwinner', 'kirdorf', 'krupp', 'siemens', 'strousberg'],
  'japan-1881': ['amamiya', 'ayukawa', 'goto', 'nezu', 'sengoku', 'tsutsumi', 'yanosuke'],
  'railway-interest-1848': ['churchill', 'speyer'],
} as const;
describe('P5C10 final approved international portraits', () => {
  it('resolves exactly the fifteen new assets only for their assigned campaigns', () => {
    const pairs = Object.entries(finalBatch).flatMap(([scenario, group]) => group.map(id => [id, scenario] as const));
    const assets = pairs.map(([id, scenario]) => historicalBaronPainting(id, scenario));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(15);
    for (const [id, scenario] of pairs) {
      expect(historicalBaronPainting(id)).toBeUndefined();
      expect(baronSitter(id, scenario)).toBeUndefined();
      for (const other of [...Object.keys(finalBatch), TRUNK, BRITAIN, 'gateway-1847']) {
        expect(Boolean(historicalBaronPainting(id, other))).toBe(other === scenario);
      }
    }
  });
  it('renders the new likenesses in mounted and compact displays', () => {
    for (const [scenarioId, group] of Object.entries(finalBatch)) for (const id of group) {
      const asset = historicalBaronPainting(id, scenarioId)!;
      for (const size of [28, 32, 84, 110]) {
        expect(renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId, size, label: id }))).toContain(asset);
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }))).toContain(asset);
    }
  });
});

const releasedPortraits = {
  "indiana-1840": [
    "fletcher"
  ],
  "ny-central-1853": [
    "ramsdell"
  ],
  "pacific-race-1864": [
    "holliday"
  ],
  "south-1865": [
    "joe-brown",
    "littlefield",
    "plant",
    "sloss"
  ],
  "railway-mania-1844": [
    "chaplin",
    "russell"
  ],
  "railway-interest-1848": [
    "chaplin",
    "russell",
    "baldwin",
    "cawdor",
    "colville",
    "dale",
    "davies",
    "henderson",
    "hodgson",
    "huish",
    "laing",
    "moon",
    "packe",
    "paget",
    "scotter",
    "stalbridge",
    "sutherland",
    "tweeddale",
    "claughton"
  ],
  "germany-1844": [
    "bleichroder",
    "furstenberg",
    "stinnes",
    "thyssen"
  ],
  "japan-1881": [
    "imamura",
    "kobayashi",
    "koyata",
    "momosuke",
    "nakamigawa"
  ]
} as const;
describe('P5C11 owner-released historical paintings', () => {
  it('resolves 35 distinct assets for 37 campaign entries with no out-of-campaign leakage', () => {
    const pairs = Object.entries(releasedPortraits).flatMap(([scenario, group]) => group.map(id => [id, scenario] as const));
    const assets = pairs.map(([id, scenario]) => historicalBaronPainting(id, scenario));
    expect(pairs).toHaveLength(37);
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(35);
    for (const [id, scenario] of pairs) {
      expect(historicalBaronPainting(id)).toBeUndefined();
      expect(baronSitter(id, scenario)).toBeUndefined();
      for (const other of [...Object.keys(releasedPortraits), TRUNK, 'gateway-1847']) {
        const expected = pairs.some(([key, campaign]) => id === key && other === campaign);
        expect(Boolean(historicalBaronPainting(id, other))).toBe(expected);
      }
    }
    for (const id of ['chaplin', 'russell']) {
      expect(historicalBaronPainting(id, BRITAIN)).toBe(historicalBaronPainting(id, 'railway-interest-1848'));
    }
  });
  it('renders each owner-released painting on compact, mounted and historical player displays', () => {
    for (const [scenarioId, group] of Object.entries(releasedPortraits)) for (const id of group) {
      const asset = historicalBaronPainting(id, scenarioId)!;
      for (const size of [28, 32, 84, 110]) {
        const markup = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId, size, label: id }));
        expect(markup).toContain(asset);
        expect(markup).toContain(`alt="${id}"`);
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }))).toContain(asset);
    }
  });
});

const closingPortraits = {
  'indiana-1840': ['merrill', 'brough', 'rose'],
  'gateway-1847': ['merrill', 'brough', 'rose', 'corning'],
  'pacific-race-1864': ['ames', 'cooke', 'dillon', 'ogden'],
} as const;
describe('P5C12 last six identities and two campaign age variants', () => {
  it('resolves eight distinct new assets over eleven campaign entries', () => {
    const pairs = Object.entries(closingPortraits).flatMap(([scenario, group]) => group.map(id => [id, scenario] as const));
    const assets = pairs.map(([id, scenario]) => historicalBaronPainting(id, scenario));
    expect(pairs).toHaveLength(11);
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(8);
    expect(historicalBaronPainting('ogden', 'gateway-1847')).toBeDefined();
    expect(historicalBaronPainting('corning', 'ny-central-1853')).toBeDefined();
    expect(historicalBaronPainting('ogden', 'gateway-1847')).not.toBe(historicalBaronPainting('ogden', 'pacific-race-1864'));
    expect(historicalBaronPainting('corning', 'ny-central-1853')).not.toBe(historicalBaronPainting('corning', 'gateway-1847'));
    for (const [id, scenario] of pairs) {
      expect(historicalBaronPainting(id)).toBeUndefined();
      expect(baronSitter(id, scenario)).toBeUndefined();
      for (const other of [...Object.keys(closingPortraits), 'ny-central-1853', TRUNK, JAPAN, GERMANY, BRITAIN, 'railway-interest-1848', 'south-1865']) {
        const expected = pairs.some(([key, campaign]) => id === key && other === campaign)
          || (id === 'ogden' && other === 'gateway-1847') || (id === 'corning' && other === 'ny-central-1853');
        expect(Boolean(historicalBaronPainting(id, other))).toBe(expected);
      }
    }
    for (const id of ['corning-1847', 'ogden-1864']) for (const scenario of Object.keys(closingPortraits)) {
      expect(historicalBaronPainting(id, scenario)).toBeUndefined();
    }
  });
  it('renders all eight assets in compact, mounted and historical player views', () => {
    for (const [scenarioId, group] of Object.entries(closingPortraits)) for (const id of group) {
      const asset = historicalBaronPainting(id, scenarioId)!;
      for (const size of [28, 32, 84, 110]) {
        expect(renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId, size, label: id }))).toContain(asset);
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }))).toContain(asset);
    }
  });
});

// Independent expectations from the owner-approved P5C13 campaign/age review.
const secondaryEntries = [
  ['drew', 'gateway-1847', 'drew-1853', 'trunk-lines-1865'],
  ['drew', 'ny-central-1853', 'drew-1853', 'trunk-lines-1865'],
  ['forbes', 'gateway-1847', 'forbes-1847', 'trunk-lines-1865'],
  ['forbes', 'indiana-1840', 'forbes-1847', 'trunk-lines-1865'],
  ['forbes', 'pacific-race-1864', 'forbes', 'trunk-lines-1865'],
  ['garrett', 'gateway-1847', 'garrett-1858', 'trunk-lines-1865'],
  ['garrett', 'indiana-1840', 'garrett-1858', 'trunk-lines-1865'],
  ['gould', 'gateway-1847', 'gould', 'trunk-lines-1865'],
  ['gould', 'ny-central-1853', 'gould', 'trunk-lines-1865'],
  ['gould', 'pacific-race-1864', 'gould', 'trunk-lines-1865'],
  ['richmond', 'ny-central-1853', 'richmond-1853', 'trunk-lines-1865'],
  ['scott', 'south-1865', 'scott', 'trunk-lines-1865'],
  ['thomson', 'gateway-1847', 'thomson-1850', 'trunk-lines-1865'],
  ['thomson', 'indiana-1840', 'thomson-1850', 'trunk-lines-1865'],
  ['thomson', 'south-1865', 'thomson', 'trunk-lines-1865'],
  ['vanderbilt', 'gateway-1847', 'vanderbilt', 'trunk-lines-1865'],
  ['vanderbilt', 'indiana-1840', 'vanderbilt', 'trunk-lines-1865'],
  ['vanderbilt', 'ny-central-1853', 'vanderbilt-1857', 'trunk-lines-1865'],
  ['guthrie', 'indiana-1840', 'guthrie-1840', 'south-1865'],
  ['hudson', 'railway-interest-1848', 'hudson', 'railway-mania-1844'],
  ['huntington', 'south-1865', 'huntington', 'pacific-race-1864'],
  ['pease', 'railway-interest-1848', 'pease', 'railway-mania-1844'],
  ['peto', 'railway-interest-1848', 'peto', 'railway-mania-1844'],
] as const;
const approvedAssetUrls = import.meta.glob<string>('../../assets/portraits/historical-painted/*.webp', { eager: true, import: 'default' });
const inventoryCounts = {
  'trunk-lines-1865': 11,
  'railway-mania-1844': 8,
  'railway-interest-1848': 39,
  'ny-central-1853': 8,
  'pacific-race-1864': 16,
  'indiana-1840': 15,
  'gateway-1847': 15,
  'south-1865': 16,
  'germany-1844': 14,
  'japan-1881': 17,
} as const;

describe('P5C13 final campaign-entry portrait coverage', () => {
  it('uses exactly the approved secondary asset for all 23 appearances, preserving the originals', () => {
    expect(secondaryEntries).toHaveLength(23);
    const variants = new Set<string>();
    let reused = 0;
    for (const [id, scenario, artKey, original] of secondaryEntries) {
      const expected = approvedAssetUrls[`../../assets/portraits/historical-painted/${artKey}.webp`];
      expect(expected, artKey).toBeDefined();
      const current = historicalBaronPainting(id, scenario);
      const primary = historicalBaronPainting(id, original);
      expect(primary).toBeDefined();
      expect(current).toBe(expected);
      expect(baronSitter(id, scenario)).toBeUndefined();
      if (id === artKey) {
        reused++;
        expect(current).toBe(primary);
      } else {
        variants.add(artKey);
        expect(current).not.toBe(primary);
        expect(historicalBaronPainting(artKey, scenario)).toBeUndefined();
      }
      expect(historicalBaronPainting(id)).toBeUndefined();
    }
    expect(reused).toBe(12);
    expect(variants.size).toBe(7);
  });
  it('resolves all 159 named appearances across ten campaigns without duplicate faces or leakage', () => {
    const allAssets = new Set<string>();
    const identities = new Set<string>();
    const knownIds = new Set<string>();
    let appearances = 0;
    const corporateEntries: string[] = [];
    for (const [scenarioId, count] of Object.entries(inventoryCounts)) {
      const campaign = RAIL_SCENARIOS.find(s => s.id === scenarioId);
      expect(campaign, scenarioId).toBeDefined();
      // Holding companies share the Baron engine type, but are not historical human sitters.
      // Keep them outside the portrait inventory and verify they have no assigned human likeness.
      const people = campaign!.barons.filter(baron => !baron.firm);
      const firms = campaign!.barons.filter(baron => baron.firm);
      expect(people, scenarioId).toHaveLength(count);
      for (const firm of firms) {
        corporateEntries.push(`${scenarioId}/${firm.id}`);
        expect(historicalBaronPainting(firm.id, scenarioId)).toBeUndefined();
      }
      const assets = new Set<string>();
      for (const baron of people) {
        knownIds.add(baron.id);
        const asset = historicalBaronPainting(baron.id, scenarioId);
        expect(asset, `${scenarioId}/${baron.id}`).toBeDefined();
        expect(baronSitter(baron.id, scenarioId)).toBeUndefined();
        assets.add(asset!);
        allAssets.add(asset!);
        identities.add(baron.id === 'forbes' && scenarioId === 'railway-interest-1848' ? 'forbes-js' : baron.id);
        appearances++;
      }
      expect(assets.size, scenarioId).toBe(count);
    }
    expect(corporateEntries.sort()).toEqual([
      'japan-1881/hozensha', 'japan-1881/toho',
      'south-1865/richmond-terminal', 'south-1865/security-co',
    ]);
    expect(appearances).toBe(159);
    expect(identities.size).toBe(124);
    expect(allAssets.size).toBe(133); // 124 identities, two P5C12 variants, seven P5C13 variants.
    for (const scenarioId of Object.keys(inventoryCounts)) {
      const roster = new Set(RAIL_SCENARIOS.find(s => s.id === scenarioId)!.barons.filter(b => !b.firm).map(b => b.id));
      for (const id of knownIds) {
        expect(Boolean(historicalBaronPainting(id, scenarioId)), `${scenarioId}/${id}`).toBe(roster.has(id));
      }
    }
  });
  it('renders the approved age or reused likeness in compact, mounted and player views', () => {
    for (const [id, scenarioId] of secondaryEntries) {
      const asset = historicalBaronPainting(id, scenarioId)!;
      for (const size of [28, 32, 84, 110]) {
        const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId, size, mount: size >= 84, label: id }));
        expect(html).toContain(asset);
        expect(html).toContain(`alt="${id}"`);
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }))).toContain(asset);
    }
  });
});
