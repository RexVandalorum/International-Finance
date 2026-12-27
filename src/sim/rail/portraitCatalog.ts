import { PAINTED_SITTERS, randomPaintedPortrait, type PaintedSitter, type PaintedPortrait, type PortraitAge, type PortraitGender, type PortraitRole } from './portraitDesign';

export const ANCESTRIES = ['European','African','Middle Eastern','South Asian','East Asian','Indigenous American'] as const;
export const HAIR_COLORS = ['Black','Dark brown','Brown','Auburn','Blond','Grey','White'] as const;
export const HAIR_STYLES = ['Bald / shaved','Side-parted','Swept back','Short curls','Receding','Pinned bun','Pinned curls','Braided crown','Waved updo'] as const;
export const FACIAL_HAIR = ['Clean-shaven','Trimmed mustache','Handlebar mustache','Sideburns','Muttonchops','Goatee','Boxed beard','Full beard','Long beard'] as const;
export type Ancestry = typeof ANCESTRIES[number];
type HairColor = typeof HAIR_COLORS[number];
type HairStyle = typeof HAIR_STYLES[number];
type FacialHair = typeof FACIAL_HAIR[number];
export type CatalogAge = Exclude<PortraitAge,'any'>;
export type CatalogGender = Exclude<PortraitGender,'any'>;
export const AGE_LABELS: Record<CatalogAge,string> = { young:'Young', mature:'Middle-aged', senior:'Elderly' };
export interface CatalogFilters {
  age?: CatalogAge;
  gender?: CatalogGender;
  ancestry?: Ancestry;
  hairColor?: HairColor;
  hairStyle?: HairStyle;
  facialHair?: FacialHair;
}
export const DEFAULT_CATALOG_FILTERS: CatalogFilters = { gender:'male' };
export const CATALOG_PAGE_SIZE = 8;
export function portraitAgeAt(arrival: number, born: number): CatalogAge {
  const years = arrival - born;
  return years < 35 ? 'young' : years < 60 ? 'mature' : 'senior';
}
// Original fictional character design tags, preserved for compatibility; unknown/hidden
// traits are not assigned a value and only appear when that filter is unrestricted.
type Tags = readonly [Ancestry | undefined, HairColor | undefined, HairStyle | undefined, FacialHair | undefined];
const E='European', A='African', EA='East Asian', SA='South Asian', ME='Middle Eastern', IA='Indigenous American';
const B='Black', D='Dark brown', R='Auburn', BL='Blond', G='Grey', W='White';
const P='Side-parted', S='Swept back', C='Short curls', RC='Receding', BN='Pinned bun', PC='Pinned curls', WA='Waved updo';
const N='Clean-shaven', M='Trimmed mustache', H='Handlebar mustache', SB='Sideburns', MC='Muttonchops', GO='Goatee', FB='Full beard', LB='Long beard', BB='Boxed beard';
const U=undefined;
const TAGS: Record<PaintedSitter,Tags> = {
 '01':[E,D,P,N], '02':[E,G,S,SB], '03':[E,G,S,LB], '04':[A,B,C,H],
 '05':[EA,B,P,N], '06':[E,R,C,H], '07':[E,W,RC,SB], '08':[ME,D,C,FB],
 '09':[A,B,C,N], '10':[SA,G,S,BB], '11':[E,D,C,N], '12':[E,G,RC,GO],
 '13':[E,BL,P,SB], '14':[A,B,C,BB], '15':[EA,B,P,M], '16':[E,R,C,FB],
 '17':[ME,D,P,M], '18':[SA,B,S,N], '19':[E,G,C,N], '20':[E,D,RC,BB],
 '21':[A,G,C,FB], '22':[E,D,S,N], '23':[E,W,RC,M], '24':[SA,B,P,MC],
 '25':[E,D,RC,H], '26':[A,B,C,N], '27':[EA,G,S,M], '28':[E,BL,S,SB],
 '29':[SA,U,U,FB], '30':[E,R,C,U], '31':[A,B,RC,M], '32':[ME,B,C,GO],
 '33':[E,W,S,FB], '34':[EA,B,P,N], '35':[SA,G,S,M], '36':[E,U,U,N],
 '37':[E,D,PC,N], '38':[A,B,PC,N], '39':[EA,B,BN,N], '40':[E,G,PC,N],
 '41':[SA,B,WA,N], '42':[U,D,PC,N], '43':[E,R,WA,N], '44':[A,G,PC,N],
 '45':[E,BL,PC,N], '46':[EA,B,BN,N], '47':[E,G,WA,N], '48':[ME,D,PC,N],
 '49':[A,G,BN,N], '50':[E,R,PC,N], '51':[EA,B,BN,N], '52':[E,D,PC,N],
 '53':[SA,B,'Braided crown',N], '54':[E,D,PC,N], '55':[E,U,U,N], '56':[A,B,BN,N],
 '57':[SA,G,BN,N], '58':[EA,B,BN,N], '59':[E,BL,PC,N], '60':[ME,D,PC,N],
 // P4A: reviewed tags for fictional character concepts, not inferred ancestry of real people.
 '61':[IA,B,P,N],
 '62':[IA,B,C,N],
 '63':[ME,D,P,M],
 '64':[ME,B,C,N],
 '65':[IA,D,P,M],
 '66':[IA,B,RC,N],
 '67':[IA,G,P,N],
 '68':[IA,W,RC,N],
 '69':[IA,B,BN,N],
 '70':[IA,B,BN,N],
 '71':[IA,G,BN,N],
 '72':[ME,B,PC,N],
 '73':[ME,G,RC,FB],
 '74':[ME,W,S,H],
 '75':[ME,G,PC,N],
 '76':[EA,G,BN,N],
 '77':[E,D,S,N],
 '78':[E,D,P,FB],
 '79':[IA,B,S,N],
 '80':[IA,D,PC,N],
 '81':[ME,G,S,LB],
 '82':[ME,D,PC,N],
 '83':[IA,B,'Braided crown',N],
 '84':[IA,B,P,N],
 '85':[EA,G,BN,N],
 '86':[ME,W,WA,N],
 '87':[IA,W,S,N],
 '88':[IA,W,BN,N],
 '89':[ME,B,C,M],
 '90':[E,R,P,MC],
 // P4B1: visually reviewed tags for the next batch of fictional portrait concepts.
 '91':[A,B,C,N],
 '92':[SA,D,WA,N],
 '93':[EA,W,RC,M],
 '94':[E,R,PC,N],
 '95':[A,G,C,FB],
 '96':[SA,B,'Braided crown',N],
 '97':[EA,B,P,N],
 '98':[A,D,PC,N],
 '99':[SA,D,S,M],
 '100':[E,G,S,MC],
 '101':[A,B,BN,N],
 '102':[SA,B,RC,BB],
 '103':[ME,D,BN,N],
 '104':[A,W,PC,N],
 '105':[EA,B,S,N],
 '106':[SA,G,BN,N],
 '107':[A,U,'Bald / shaved',M],
 '108':[SA,B,C,N],
 '109':[ME,D,WA,N],
 '110':[A,B,PC,N],
 '111':[SA,B,S,FB],
 '112':[EA,B,BN,N],
 '113':[A,W,RC,LB],
 '114':[SA,D,BN,N],
 '115':[EA,B,RC,M],
 '116':[IA,D,WA,N],
 '117':[A,B,'Braided crown',N],
 '118':[SA,B,P,N],
 '119':[E,BL,P,M],
 '120':[A,B,C,BB],
 '121':[SA,B,'Braided crown',N],
 '122':[EA,G,S,FB],
 '123':[E,W,WA,N],
 '124':[A,G,BN,N],
 '125':[EA,B,PC,N],
 '126':[SA,D,P,H],
 '127':[A,B,C,GO],
 '128':[SA,B,WA,N],
 '129':[EA,D,'Braided crown',N],
 '130':[ME,B,P,BB],
 // P4B2: additional reviewed fictional portraits; designed demographic and visible grooming tags.
 '131':[ME,W,'Braided crown',N],
 '132':[IA,B,BN,N],
 '133':[EA,W,BN,N],
 '134':[SA,W,WA,N],
 '135':[A,G,RC,N],
 '136':[ME,B,P,N],
 '137':[IA,G,'Braided crown',N],
 '138':[E,'Brown',WA,N],
 '139':[EA,B,P,M],
 '140':[SA,D,PC,N],
 '141':[A,B,'Braided crown',N],
 '142':[IA,B,S,N],
 '143':[SA,W,'Braided crown',N],
 '144':[EA,W,WA,N],
 '145':[IA,B,C,N],
 '146':[ME,G,WA,N],
 '147':[A,B,PC,N],
 '148':[EA,B,RC,N],
 '149':[SA,D,P,GO],
 '150':[IA,B,WA,N],
 '151':[A,G,'Braided crown',N],
 '152':[EA,B,'Braided crown',N],
 '153':[EA,B,WA,N],
 '154':[ME,W,S,FB],
 '155':[IA,B,PC,N],
 '156':[SA,G,RC,M],
 '157':[A,B,PC,N],
 '158':[EA,G,WA,N],
 '159':[ME,B,'Braided crown',N],
 '160':[IA,G,P,N],
 '161':[SA,G,WA,N],
 '162':[E,R,WA,N],
 '163':[ME,D,PC,N],
 '164':[A,B,C,N],
 '165':[IA,B,'Braided crown',N],
 '166':[EA,W,P,N],
 '167':[ME,W,PC,N],
 '168':[SA,B,WA,N],
 '169':[A,W,C,GO],
 '170':[IA,B,P,M],
 '171':[EA,B,S,N],
 '172':[ME,B,'Braided crown',N],
 '173':[IA,W,PC,N],
 '174':[A,D,WA,N],
 '175':[E,BL,PC,N],
 // P4B3: additional reviewed fictional portraits; designed demographic and visible grooming tags.
 '176':[ME,D,C,M],
 '177':[SA,B,BN,N],
 '178':[EA,G,RC,GO],
 '179':[IA,W,BN,N],
 '180':[ME,'Brown',RC,N],
 '181':[EA,B,PC,N],
 '182':[IA,D,WA,N],
 '183':[E,R,'Braided crown',N],
 '184':[A,B,PC,N],
 '185':[IA,D,S,N],
 '186':[A,W,BN,N],
 '187':[ME,D,WA,N],
 '188':[ME,G,'Braided crown',N],
 '189':[SA,B,P,MC],
 '190':[SA,G,PC,N],
 '191':[EA,B,S,GO],
 '192':[EA,B,BN,N],
 '193':[EA,G,'Braided crown',N],
 '194':[IA,B,P,M],
 '195':[IA,D,BN,N],
 '196':[E,R,C,N],
 '197':[SA,D,P,M],
 '198':[ME,D,BN,N],
 '199':[EA,B,C,M],
 '200':[IA,G,RC,N],
 '201':[IA,G,WA,N],
 '202':[SA,B,PC,N],
 '203':[ME,B,S,GO],
 '204':[EA,D,'Braided crown',N],
 '205':[IA,B,RC,M],
 '206':[A,G,C,M],
 '207':[E,BL,'Braided crown',N],
 '208':[ME,B,C,MC],
 '209':[SA,G,RC,GO],
 '210':[ME,G,S,BB],
 '211':[EA,W,S,M],
 '212':[IA,B,'Braided crown',N],
 '213':[EA,B,P,N],
 '214':[SA,B,C,BB],
 '215':[A,D,C,FB],
 '216':[E,W,'Braided crown',N],
 '217':[SA,D,'Braided crown',N],
 // P4B4: reviewed fictional portrait concepts and visible grooming.
 '218':[A,B,C,N],
 '219':[A,B,PC,N],
 '220':[ME,W,P,GO],
 '221':[ME,D,'Braided crown',N],
 '222':[SA,G,RC,FB],
 '223':[EA,G,RC,GO],
 '224':[EA,B,BN,N],
 '225':[IA,B,'Braided crown',N],
 '226':[IA,W,BN,N],
 '227':[E,'Brown',BN,N],
 '228':[A,B,C,GO],
 '229':[A,D,PC,N],
 '230':[ME,G,C,N],
 '231':[ME,B,BN,N],
 '232':[SA,W,S,MC],
 '233':[IA,W,RC,N],
 '234':[A,G,WA,N],
 '235':[ME,D,PC,N],
 '236':[SA,B,P,N],
 '237':[EA,B,P,N],
 '238':[IA,D,P,N],
 '239':[E,BL,S,M],
 '240':[E,W,RC,N],
 '241':[E,R,PC,N],
 '242':[A,W,RC,LB],
 '243':[A,B,'Braided crown',N],
 '244':[ME,B,P,H],
 '245':[ME,W,BN,N],
 '246':[SA,B,RC,N],
 '247':[SA,D,WA,N],
 '248':[EA,B,P,GO],
 '249':[EA,B,PC,N],
 '250':[IA,B,S,N],
 '251':[A,U,'Bald / shaved',N],
 '252':[A,B,'Braided crown',N],
 '253':[ME,W,RC,LB],
 '254':[ME,D,PC,N],
 '255':[SA,G,P,N],
 '256':[IA,G,S,N],
 '257':[E,D,BN,N],
 '258':[A,U,'Bald / shaved',BB],
 '259':[ME,B,C,N],
 '260':[SA,B,BN,N],
 '261':[EA,W,PC,N],
 '262':[IA,D,'Braided crown',N],
 // P4B5: complete base demographic coverage with reviewed fictional concepts and visible grooming.
 '263':[ME,G,PC,N],
 '264':[SA,W,'Braided crown',N],
 '265':[SA,G,PC,N],
 '266':[EA,G,WA,N],
 '267':[IA,W,PC,N],
 '268':[ME,D,WA,N],
 '269':[SA,B,'Braided crown',N],
 '270':[EA,B,BN,N],
 '271':[IA,D,PC,N],
 '272':[E,'Brown',WA,N],
 '273':[A,B,BN,N],
 '274':[SA,D,WA,N],
 '275':[EA,B,'Braided crown',N],
 '276':[IA,D,BN,N],
 '277':[E,W,BN,N],
 '278':[E,G,PC,N],
 '279':[A,W,'Braided crown',N],
 '280':[ME,D,S,SB],
 '281':[SA,'Brown',P,H],
 '282':[EA,B,C,N],
 '283':[IA,D,S,N],
 '284':[A,B,C,LB],
 '285':[ME,U,'Bald / shaved',BB],
 '286':[SA,D,S,LB],
 '287':[EA,B,RC,MC],
 '288':[IA,B,P,M],
 '289':[A,W,C,MC],
 '290':[EA,W,S,LB],
 '291':[IA,G,S,M],
 // P4C: targeted appearance-filter expansion with reviewed fictional concepts.
 '292':[E,'Brown','Braided crown',N],
 '293':[E,BL,BN,N],
 '294':[E,G,'Braided crown',N],
 '295':[ME,D,PC,N],
 '296':[ME,'Brown',WA,N],
 '297':[SA,D,PC,N],
 '298':[EA,D,WA,N],
 '299':[EA,D,PC,N],
 '300':[IA,D,BN,N],
 '301':[IA,'Brown',WA,N],
 '302':[A,W,WA,N],
 '303':[E,'Brown',P,H],
 '304':[E,BL,S,N],
 '305':[E,G,P,H],
 '306':[A,B,C,MC],
 '307':[A,D,RC,SB],
 '308':[ME,'Brown',P,H],
 '309':[ME,R,S,H],
 '310':[SA,D,S,SB],
 '311':[SA,G,P,H],
 '312':[EA,'Brown',P,H],
 '313':[EA,B,S,LB],
 '314':[IA,G,S,SB],
 '315':[E,U,'Bald / shaved',M],
 '316':[E,U,'Bald / shaved',FB],
 '317':[E,U,'Bald / shaved',LB],
 '318':[SA,U,'Bald / shaved',N],
 '319':[SA,U,'Bald / shaved',BB],
 '320':[SA,U,'Bald / shaved',MC],
 '321':[EA,U,'Bald / shaved',N],
 '322':[EA,U,'Bald / shaved',GO],
 '323':[IA,U,'Bald / shaved',N],
 '324':[IA,U,'Bald / shaved',N],
 '325':[ME,U,'Bald / shaved',M],
 '326':[A,U,'Bald / shaved',M],
 // P4C2: distinct alternatives to previously single-result filter combinations.
 '327':[E,R,PC,N],
 '328':[A,B,BN,N],
 '329':[ME,B,BN,N],
 '330':[SA,B,BN,N],
 '331':[EA,B,PC,N],
 '332':[IA,B,BN,N],
 '333':[E,W,BN,N],
 '334':[A,W,BN,N],
 '335':[ME,W,PC,N],
 '336':[SA,W,WA,N],
 '337':[EA,W,BN,N],
 '338':[IA,G,BN,N],
 '339':[E,W,RC,M],
 '340':[A,G,C,M],
 '341':[ME,G,RC,FB],
 '342':[SA,G,S,M],
 '343':[EA,G,S,M],
 '344':[E,D,PC,N],
 '345':[A,D,PC,N],
 '346':[ME,B,PC,N],
 '347':[SA,B,BN,N],
 '348':[EA,B,'Braided crown',N],
 '349':[IA,D,PC,N],
 '350':[E,D,P,N],
 '351':[A,B,C,GO],
 '352':[ME,D,P,M],
 '353':[SA,B,S,N],
 '354':[EA,B,C,N],
 '355':[IA,B,P,N],
 '356':[E,D,P,FB],
 '357':[A,B,C,BB],
 '358':[ME,D,P,M],
 '359':[SA,B,S,FB],
 '360':[EA,B,RC,M],
 '361':[IA,B,P,N],
};
// Preserve the exact pre-audit metadata for historical metrics and legacy filtered generation.
export const PORTRAIT_PRE_AUDIT_CATALOG = PAINTED_SITTERS.map(s => {
  const [ancestry,hairColor,hairStyle,facialHair] = TAGS[s.id];
  return { ...s, ancestry,hairColor,hairStyle,facialHair };
});
// P4C3: conservative visual review of all 361 existing artworks. IDs and demographics stay fixed.
const REVIEWED_TAGS: Partial<Record<PaintedSitter,Tags>> = {
 '02':[E,G,S,MC], // Broad side whiskers connected to mustache
 '17':[ME,D,C,M], // Short curls, no distinct part
 '24':[SA,B,C,MC], // Short curls, no distinct part
 '38':[A,G,PC,N], // Predominantly gray curls
 '53':[SA,B,U,N], // Long hanging braid, not a braided crown
};
export const PORTRAIT_CATALOG = PAINTED_SITTERS.map(s => {
  const [ancestry,hairColor,hairStyle,facialHair] = REVIEWED_TAGS[s.id] ?? TAGS[s.id];
  return { ...s, ancestry,hairColor,hairStyle,facialHair };
});
export type CatalogEntry = typeof PORTRAIT_CATALOG[number];
function matches(s: CatalogEntry, f: CatalogFilters): boolean {
  return (!f.age || s.age===f.age) && (!f.gender || s.gender===f.gender)
    && (!f.ancestry || s.ancestry===f.ancestry) && (!f.hairColor || s.hairColor===f.hairColor)
    && (!f.hairStyle || s.hairStyle===f.hairStyle) && (!f.facialHair || s.facialHair===f.facialHair);
}
export function filterPortraitCatalog(f: CatalogFilters = {}) {
  return PORTRAIT_CATALOG.filter(s => matches(s,f));
}
export function selectCatalogPortrait(design: PaintedPortrait, entries: readonly CatalogEntry[]): PaintedPortrait | undefined {
  const sitter=entries.find(s=>s.id===design.sitter) ?? entries[0];
  if (!sitter) return undefined;
  if (sitter.id === design.sitter) return { ...design };
  const next = {...design, sitter:sitter.id};
  delete next.ornamentPosition;
  return next;
}
// Keep the initial 60 IDs fixed for this generator revision; persist the chosen
// design when creating a new character. No simulation RNG or display names.
const REVISION_ONE = PORTRAIT_PRE_AUDIT_CATALOG.slice(0,60);
export function catalogRevisionOne(filters: CatalogFilters = {}) { return REVISION_ONE.filter(s=>matches(s,filters)); }
export function generateCatalogPortrait(seed: number|string, characterId: string, role: PortraitRole='npc', filters: CatalogFilters={}): PaintedPortrait | undefined {
  const pool=catalogRevisionOne(filters);
  if (!pool.length) return undefined;
  let hash=2166136261;
  for (const c of JSON.stringify(['catalog-v1',seed,characterId])) hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return {...randomPaintedPortrait(seed,characterId,role,{version:2}),sitter:pool[(hash>>>0)%pool.length]!.id};
}
export function catalogCoverage() {
  return (['male','female'] as const).flatMap(gender => (['young','mature','senior'] as const).flatMap(age=>ANCESTRIES.map(ancestry=>({
    gender,age,ancestry,count:filterPortraitCatalog({gender,age,ancestry}).length
  }))));
}

/**
 * A face for a generated man or woman: one of the catalog sitters of that
 * gender and age band whose ancestry is one of those given, always the same
 * for the same key. If no sitter of that age fits, any age of the right
 * ancestry will do. The whole catalog is used, so portraits added later join
 * the pool for people made after they arrive; callers save the result so a
 * person keeps his face. `slot` spreads a list of candidates drawn from one key
 * over different faces. `upTo` limits the pool to the first sitters, for
 * fallbacks that must not change when art is added.
 */
export function pickCatalogFace(seed: number|string, characterId: string, role: PortraitRole,
  want: { gender: CatalogGender; age?: CatalogAge; ancestries: readonly Ancestry[] }, slot = 0, upTo?: number): PaintedPortrait | undefined {
  const all = upTo ? PORTRAIT_CATALOG.slice(0, upTo) : PORTRAIT_CATALOG;
  const fits = all.filter(s => s.gender===want.gender && !!s.ancestry && want.ancestries.includes(s.ancestry));
  const aged = want.age ? fits.filter(s => s.age===want.age) : fits;
  const pool = aged.length ? aged : fits;
  if (!pool.length) return undefined;
  let hash=2166136261;
  for (const c of JSON.stringify(['face-v1',seed,characterId])) hash=Math.imul(hash^c.charCodeAt(0),16777619);
  // FNV's low bits barely mix, and the pools are small, so finish the hash before taking a remainder.
  hash^=hash>>>16; hash=Math.imul(hash,0x85ebca6b); hash^=hash>>>13; hash=Math.imul(hash,0xc2b2ae35); hash^=hash>>>16;
  return {...randomPaintedPortrait(seed,`${characterId}|${slot}`,role,{version:2}),sitter:pool[((hash>>>0)+slot)%pool.length]!.id};
}
