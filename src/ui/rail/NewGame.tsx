import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_PORTRAIT, playableBarons,
  type NewGameOptions, type Portrait as P,
} from '../../sim/rail/player';
import { buildNetwork, routeMiles } from '../../sim/rail/network';
import { enterScenario } from '../../sim/rail/railGame';
import { isSouth, inNation, nationOf } from '../../sim/rail/era';
import { DIFFICULTIES, DIFFICULTY_ORDER, type Difficulty } from '../../sim/rail/difficulty';
import { BARON_TRAITS, MAX_TRAITS, TRAIT_IDS, TRAITS, type TraitId } from '../../sim/rail/traits';
import { BACKGROUND_BRIEF, BACKGROUND_IDS, backgroundsFor, type BackgroundId } from '../../sim/rail/backgrounds';
import { PAIRINGS, pairingsOf, type Pairing } from '../../sim/rail/pairings';
import { fxLines } from '../../sim/rail/baronFx';
import { BARON_UPBRINGING, FAMILY, familyIds, familyLabel, SCHOOLING, schoolingIds, schoolingLabel, type FamilyId, type SchoolingId, type Upbringing } from '../../sim/rail/upbringing';
import { fortuneScale, roundFortune } from '../../sim/rail/fortune';
import type { SandboxOptions } from '../../sim/rail/sandbox';
import type { RailScenario } from '../../sim/rail/types';
import { formatDollars } from '../format';
import { MIN_CHARTER_CASH, MIN_FOUNDING_CAPITAL, MIN_OWNERSHIP } from '../../sim/rail/building';
import { PortraitStudio } from '../paint/PortraitStudio';
import { UpbringingTiles } from '../paint/UpbringingTiles';
import { portraitTitle } from '../paint/PortraitPickerUi';
import { CalibratedPortraitControls } from '../paint/CalibratedPortraitControls';
import catalogArt from '../paint/art/portrait-catalog.webp';
import studioArt from '../paint/art/portrait-studio.webp';
import { defaultStudioRecipe, studioBasesFor, type StudioAncestry, type StudioRecipe } from '../../../scripts/portrait-studio/pe4/studio.mjs';
import { DEFAULT_P2_PAINTED_PORTRAIT } from '../../sim/rail/portraitDesign';
import { DEFAULT_CATALOG_FILTERS, filterPortraitCatalog, portraitAgeAt, selectCatalogPortrait, type CatalogFilters } from '../../sim/rail/portraitCatalog';
import { BaronPortrait } from '../paint/BaronPortrait';
import { BIOGRAPHIES } from './biographies';
import { FIGURES } from './history';
import { HistoryPages } from './History';
import { preloadPainting } from './RailMap';
import type { Baron } from '../../sim/rail/types';

/** A multiplier as the change it makes, for the difficulty tooltips. */
const pct = (k: number) => (k === 1 ? 'as standard' : `${k > 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)}%`);

export function TraitChips({ traits }: { traits: TraitId[] }) {
  return (
    <span className="trait-chips">
      {traits.map((t) => <span key={t} className="trait-chip" tabIndex={0} data-tip={traitTip(t)}>{TRAITS[t].label}</span>)}
    </span>
  );
}

/** A trait's full gift and cost, for its tooltip. */
export const traitTip = (t: TraitId) => `+ ${TRAITS[t].good}\n− ${TRAITS[t].bad}`;

/** A trait as a tile: its name, the gift and the cost in a few words, and the whole of it in the tip. */
function TraitTileBody({ t }: { t: TraitId }) {
  return (
    <>
      <strong>{portraitTitle(TRAITS[t].label)}</strong>
      <span className="up small">+ {TRAITS[t].brief[0]}</span>
      <span className="down small">− {TRAITS[t].brief[1]}</span>
    </>
  );
}

/** A baron's traits as a row of tiles. */
export function TraitTiles({ traits }: { traits: TraitId[] }) {
  if (!traits.length) return null;
  return (
    <ul className="plain trait-tiles" aria-label="Traits">
      {traits.map((t) => <li key={t} className="trait-tile" tabIndex={0} data-tip={traitTip(t)}><TraitTileBody t={t} /></li>)}
    </ul>
  );
}

/** What a pairing of background and trait means, for its tooltip. */
export const pairingTip = (x: Pairing) => [x.line, ...fxLines(x.fx).map((l) => `${l}.`)].join(' ');

const fxTip = (fx: Parameters<typeof fxLines>[0]) => fxLines(fx).map((l) => `${l}.`).join(' ');

/** How a baron was raised, as chips with their effects in the tips. */
export function UpbringingChips({ upbringing }: { upbringing?: Upbringing }) {
  if (!upbringing?.schooling && !upbringing?.family) return null;
  return (
    <span className="trait-chips upbringing-chips">
      {upbringing.schooling && <span className="trait-chip upbringing-chip" tabIndex={0} data-tip={fxTip(SCHOOLING[upbringing.schooling].fx)}>{schoolingLabel(upbringing.schooling)}</span>}
      {upbringing.family && <span className="trait-chip upbringing-chip" tabIndex={0} data-tip={fxTip(FAMILY[upbringing.family].fx)}>{familyLabel(upbringing.family)}</span>}
    </span>
  );
}

/** The pairings a baron of your own making has, as small tiles. */
export function PairingTiles({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <ul className="plain pairing-tiles" aria-label="Pairings">
      {ids.map((id) => <li key={id} className="pairing-tile" tabIndex={0} data-tip={pairingTip(PAIRINGS[id]!)}>✦ {PAIRINGS[id]!.label}</li>)}
    </ul>
  );
}

/** The chosen baron in full: his likeness, what he starts with, his traits and a short life. */
/** A red mark on a start whose money cannot yet charter a road of its own, with the sum it needs in the tip. */
function ShortOfCharter({ cash }: { cash: number }) {
  if (cash >= MIN_CHARTER_CASH) return null;
  return (
    <span className="down small short-charter" data-tip={`A charter needs ${formatDollars(MIN_CHARTER_CASH)} of your own, ${Math.round(MIN_OWNERSHIP * 100)}% of the smallest company, ${formatDollars(MIN_FOUNDING_CAPITAL)}. This start has ${formatDollars(cash)}, so build up money on the market or buy into a road before founding one.`}>
      ⚠ Can't charter a road yet
    </span>
  );
}

function BaronSheet({ scenario, baron, scale = 1, onLife }: { scenario: RailScenario; baron: Baron; scale?: number; onLife?: () => void }) {
  const bio = BIOGRAPHIES.find((x) => x.id === baron.id);
  // One short paragraph. The whole life is in History, a click on the name away.
  const life = baron.blurb || bio?.paragraphs[0];
  const roads = scenario.railroads.filter((r) => r.baron === baron.id);
  const miles = roads.reduce((s, r) => s + routeMiles(r), 0);
  return (
    <div className="baron-sheet small" aria-live="polite">
      <div className="baron-sheet-head">
        <BaronPortrait scenarioId={scenario.id} id={baron.id} size={110} label={baron.name} />
        <div>
          <h3>{onLife ? <button type="button" className="link baron-life-link" data-tip="Read his life in History" onClick={onLife}>{baron.name}</button> : baron.name}</h3>
          {bio && <p className="quiet">Born {bio.born}.<br />Died {bio.died}.</p>}
          <UpbringingChips upbringing={BARON_UPBRINGING[baron.id]} />
        </div>
      </div>
      <dl className="baron-stats">
        <div><dt>Fortune</dt><dd>{formatDollars(roundFortune((baron.cash ?? 0) * scale))}</dd></div>
        <div><dt>Roads</dt><dd>{roads.length ? roads.map((r) => r.short).join(', ') : 'None yet'}</dd></div>
        <div><dt>Track</dt><dd>{miles.toLocaleString('en-US')} miles</dd></div>
      </dl>
      <TraitTiles traits={BARON_TRAITS[baron.id] ?? []} />
      {life && <p>{life}</p>}
    </div>
  );
}

/** Choose who to play: a baron of history, or one of your own making. */
const START_HOMES: Partial<Record<BackgroundId, string>> = { rhinelander: 'cologne', berlinBanker: 'berlin', junker: 'konigsberg', financier: 'london', promoter: 'bradford', daimyo: 'jp-tokyo', edoMerchant: 'jp-tokyo', cottonMan: 'jp-osaka' };

export function NewGame({ scenario, rules, onStart, onCancel }: { scenario: RailScenario; rules?: SandboxOptions; onStart: (o: NewGameOptions) => void; onCancel?: () => void }) {
  enterScenario(scenario.id);
  // Paint the map while the player chooses, so the game opens on the painted map.
  useEffect(() => preloadPainting(scenario.id), [scenario.id]);
  const [mode, setMode] = useState<'baron' | 'own'>('baron');
  const [difficulty, setDifficulty] = useState<Difficulty>('executive');
  const [oldAge, setOldAge] = useState(true);
  const barons = playableBarons(scenario.barons);
  const [pick, setPick] = useState(barons[0]?.id ?? '');
  const [name, setName] = useState('');
  // A man of your own making is of the age to be on the Street the year he arrives.
  const arrival = Math.max(rules?.calendar ?? scenario.startYear, rules?.startYear ?? 0);
  const [born, setBorn] = useState(arrival - 35);
  // The big cities, or in a country of small towns the dozen largest.
  const bySize = scenario.cities.filter((c) => nationOf(scenario.id) === 'us' || !c.edge).sort((a, b) => b.population - a.population);
  const big = bySize.filter((c) => c.population >= 40_000);
  const homes = big.length >= 4 && !isSouth(scenario.id) ? big : bySize.slice(0, isSouth(scenario.id) ? 20 : 12);
  // Some of the starts come from somewhere.
  const homeFor = (id: BackgroundId) => homes.find((c) => c.id === START_HOMES[id])?.id ?? homes[0]?.id ?? '';
  const [home, setHome] = useState(() => homeFor(BACKGROUND_IDS[0]!));
  const [traits, setTraits] = useState<TraitId[]>([]);
  const [background, setBackground] = useState<BackgroundId>(BACKGROUND_IDS[0]!);
  const [schooling, setSchooling] = useState<SchoolingId | ''>('');
  const [family, setFamily] = useState<FamilyId | ''>('');
  const [homePicked, setHomePicked] = useState(false);
  const [busy, setBusy] = useState(false);
  // On a calendar of your own the barons' fortunes are of its year; a man of your own making has the money of the year he arrives.
  const opens = rules?.calendar ?? scenario.startYear;
  const scale = fortuneScale(scenario.startYear, opens);
  const BACKGROUNDS = backgroundsFor(Math.max(opens, rules?.startYear ?? 0));
  const late = !!rules && mode === 'own' && (rules.startYear ?? 0) > (rules.calendar ?? scenario.startYear);
  const [filters, setFilters] = useState<CatalogFilters>({ ...DEFAULT_CATALOG_FILTERS, ancestry: 'European' });
  const [face, setFace] = useState<P>(() => ({ ...DEFAULT_PORTRAIT, painted: { ...DEFAULT_P2_PAINTED_PORTRAIT } }));
  const [portraitMethod, setPortraitMethod] = useState<'catalog' | 'studio'>('catalog');
  const [studioDraft, setStudioDraft] = useState<StudioRecipe>();
  const [studioAncestry, setStudioAncestry] = useState<StudioAncestry | ''>('European');
  const age = portraitAgeAt(arrival, born);
  const matches = filterPortraitCatalog({ ...filters, age });
  const selectedDesign = selectCatalogPortrait(face.painted ?? DEFAULT_P2_PAINTED_PORTRAIT, matches);
  const catalogFace = selectedDesign ? { ...face, painted: selectedDesign, studio: undefined, photo: undefined, sitter: undefined } : undefined;
  const studioChoices = studioBasesFor(age, filters.gender ?? 'male', studioAncestry || undefined);
  const studioBase = studioChoices.find(s => s.id === studioDraft?.base)?.id ?? studioChoices[0]?.id;
  const studioRecipe = studioBase ? (studioDraft?.base === studioBase ? studioDraft : defaultStudioRecipe(studioBase)) : undefined;
  // Keep an age/gender-compatible catalog fallback for older builds and failed art loads.
  const fallbackFilters = { age, gender: filters.gender ?? 'male' as const };
  const matchingFallbacks = filterPortraitCatalog({ ...fallbackFilters, ancestry: studioChoices.find(s => s.id === studioBase)?.ancestry });
  const studioFallback = selectCatalogPortrait(face.painted ?? DEFAULT_P2_PAINTED_PORTRAIT, matchingFallbacks.length ? matchingFallbacks : filterPortraitCatalog(fallbackFilters));
  const selectedFace = portraitMethod === 'catalog' ? catalogFace
    : studioRecipe ? { ...DEFAULT_PORTRAIT, painted: studioFallback, studio: studioRecipe } : undefined;
  const begin = () => {
    if (mode === 'own' && !selectedFace) return;
    const o: NewGameOptions = mode === 'baron' ? { baron: pick, difficulty, oldAge, sandbox: rules } : { name, born, home, traits, portrait: selectedFace, background, upbringing: { ...(schooling ? { schooling } : {}), ...(family ? { family } : {}) }, difficulty, oldAge, sandbox: rules };
    if (!late) return onStart(o);
    // Playing out the years before you arrive takes a few seconds, so say so first.
    setBusy(true);
    setTimeout(() => onStart(o), 30);
  };
  // A start's whole story, for its tile's tip.
  const backgroundTip = (id: BackgroundId) => {
    const b = BACKGROUNDS[id];
    return [b.money, `+ ${b.edge}`, `− ${b.catch}`, `With you from the first month are ${b.cast.replace(/^./, (c) => c.toLowerCase())}`].join('\n');
  };
  const toggle = (t: TraitId) => setTraits(traits.includes(t) ? traits.filter((x) => x !== t) : traits.length < MAX_TRAITS ? [...traits, t] : traits);
  const chosen = barons.find((b) => b.id === pick);
  // A click on the baron's name opens his life in History, over the picker.
  const [lifeOf, setLifeOf] = useState<string | null>(null);
  const network = useMemo(() => (lifeOf ? buildNetwork(scenario) : null), [lifeOf, scenario]);
  const hasLife = (id: string) => BIOGRAPHIES.some((x) => x.id === id) || FIGURES.some((x) => x.id === id);
  return (
    <div className="modal-back" role="presentation">
      <div className={`modal new-game${mode === 'baron' ? ' fit' : ''}`} role="dialog" aria-modal="true" aria-labelledby="new-game-title">
        <h2 id="new-game-title">{rules ? scenario.region : scenario.name}</h2>
        <p className="quiet small">{rules ? `${rules.calendar ?? scenario.startYear} to ${rules.endYear === null ? 'no end' : rules.endYear ?? scenario.endYear}` : `${scenario.startYear} to ${scenario.endYear}`}. Who are you?</p>
        <div className="segmented" role="tablist">
          <button role="tab" aria-selected={mode === 'baron'} className={mode === 'baron' ? 'active' : ''} onClick={() => setMode('baron')}>Play a Baron of History</button>
          <button role="tab" aria-selected={mode === 'own'} className={mode === 'own' ? 'active' : ''} onClick={() => setMode('own')}>Make Your Own</button>
        </div>
        {mode === 'baron' ? (
          <>
            <div className="baron-picker">
              <ul className="plain baron-list" role="radiogroup" aria-label="Barons">
                {barons.map((b) => (
                  <li key={b.id}>
                    <button role="radio" aria-checked={pick === b.id} className={`baron-row${pick === b.id ? ' active' : ''}`} onClick={() => setPick(b.id)}>
                      <BaronPortrait scenarioId={scenario.id} id={b.id} size={32} mount={false} label={b.name} />
                      <span className="baron-row-text">
                        <strong>{b.name}</strong>
                        <span className="small quiet">{formatDollars(roundFortune((b.cash ?? 0) * scale))}</span>
                        {!scenario.railroads.some((r) => r.baron === b.id) && <ShortOfCharter cash={roundFortune((b.cash ?? 0) * scale)} />}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {chosen && <BaronSheet scenario={scenario} baron={chosen} scale={scale} onLife={hasLife(chosen.id) ? () => setLifeOf(chosen.id) : undefined} />}
            </div>
          </>
        ) : (
          <div className="make-own">
            <div className="catalog-identity">
                <label className="desk-row"><span>Name</span><input value={name} maxLength={40} placeholder={inNation(scenario.id, 'Josiah Q. Harkness', 'Josiah Harkness', 'Johann Harkness', 'Harada Jozaburo')} onChange={(e) => setName(e.target.value)} /></label>
                <div className="catalog-birth-age">
                <label className="desk-row"><span>Year of Birth</span>
                  <select aria-label="Year of Birth" value={born} onChange={(e) => setBorn(Number(e.target.value))}>
                    {Array.from({ length: 61 }, (_, i) => arrival - 80 + i).map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </label>
                <label className="desk-row catalog-current-age"><span>Age</span><input aria-label="Age" readOnly value={arrival - born} /></label>
                </div>
                <label className="desk-row" data-tip={`You start with no railroad and no wife. ${inNation(scenario.id, 'Living in a state makes its legislature a little kinder.', 'Living in a country makes its committees a little kinder.', 'Living in a state makes its government a little kinder.', 'Living in a prefecture makes its governor a little kinder.')}`}><span>Hometown</span>
                  <select aria-label="Hometown" value={home} onChange={(e) => { setHome(e.target.value); setHomePicked(true); }}>
                    {homes.map((c) => <option key={c.id} value={c.id}>{c.name === c.state ? c.name : `${c.name}, ${c.state}`}</option>)}
                  </select>
                </label>
            </div>
            <div className="upbringing-choice-list">
              <UpbringingTiles label="Family" choices={familyIds().map(id => ({ id, label: familyLabel(id), effects: fxTip(FAMILY[id].fx) }))} value={family} onChange={setFamily} />
              <UpbringingTiles label="Schooling" choices={schoolingIds().map(id => ({ id, label: schoolingLabel(id), effects: fxTip(SCHOOLING[id].fx) }))} value={schooling} onChange={setSchooling} />
            </div>
            <hr className="portrait-section-divider" />
            <div className="portrait-method" role="group" aria-label="Portrait Method">
              <button type="button" aria-pressed={portraitMethod==='catalog'} onClick={()=>setPortraitMethod('catalog')}><img src={catalogArt} alt="" /><span>Portrait Catalog</span></button>
              <button type="button" aria-pressed={portraitMethod==='studio'} onClick={()=>setPortraitMethod('studio')}><img src={studioArt} alt="" /><span>Custom Portrait Studio</span></button>
            </div>
            {portraitMethod === 'catalog' ? <PortraitStudio value={catalogFace} onChange={setFace} name={name} age={age}
              filters={filters} onFiltersChange={setFilters} matches={matches} />
              : <CalibratedPortraitControls value={studioRecipe} onChange={setStudioDraft} name={name} age={age}
                  gender={filters.gender??'male'} onGender={gender=>setFilters({...filters,gender,facialHair:undefined,hairStyle:undefined})}
                  choices={studioChoices} ancestry={studioAncestry} onAncestry={setStudioAncestry} onBase={id=>setStudioDraft(defaultStudioRecipe(id))}
                  onCatalog={()=>setPortraitMethod('catalog')} />}
            <p className="small">Where did your money come from?</p>
            <ul className="plain background-cards" role="radiogroup" aria-label="Background">
              {BACKGROUND_IDS.map((id) => (
                <li key={id}>
                  <button type="button" role="radio" aria-checked={background === id} className={`background-card${background === id ? ' active' : ''}`} data-tip={backgroundTip(id)} onClick={() => { setBackground(id); if (!homePicked) setHome(homeFor(id)); }}>
                    <strong>{portraitTitle(BACKGROUNDS[id].label)}</strong>
                    <span className="small quiet">{formatDollars(BACKGROUNDS[id].cash)}{BACKGROUNDS[id].backed ? ', mostly not yours' : ''}</span>
                    <span className="up small">+ {BACKGROUND_BRIEF[id][0]}</span>
                    <span className="down small">− {BACKGROUND_BRIEF[id][1]}</span>
                    <ShortOfCharter cash={BACKGROUNDS[id].cash} />
                  </button>
                </li>
              ))}
            </ul>
            <p className="small">Pick up to {MAX_TRAITS} traits ({traits.length} chosen).</p>
            <ul className="plain trait-cards" role="group" aria-label="Traits">
              {TRAIT_IDS.map((t) => {
                const on = traits.includes(t);
                const pair = PAIRINGS[`${background}|${t}`];
                return (
                  <li key={t}>
                    <button type="button" aria-pressed={on} disabled={!on && traits.length >= MAX_TRAITS} className={`background-card trait-card${on ? ' active' : ''}`} data-tip={traitTip(t)} onClick={() => toggle(t)}>
                      <TraitTileBody t={t} />
                      {pair && <span className="pair-mark small" data-tip={pairingTip(pair)}>✦ {pair.label}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
            <PairingTiles ids={pairingsOf({ background, traits })} />
          </div>
        )}
        <fieldset className="difficulty">
          <legend className="label">Difficulty</legend>
          <div className="segmented" role="radiogroup" aria-label="Difficulty">
            {DIFFICULTY_ORDER.map((d) => (
              <button key={d} type="button" role="radio" aria-checked={difficulty === d} className={difficulty === d ? 'active' : ''} onClick={() => setDifficulty(d)}
                data-tip={`Starting money ${pct(DIFFICULTIES[d].cash)}, bank credit ${pct(DIFFICULTIES[d].credit)}${DIFFICULTIES[d].rate ? `, its interest ${DIFFICULTIES[d].rate > 0 ? '+' : '−'}${Math.abs(Math.round(DIFFICULTIES[d].rate * 1000) / 10)} point` : ''}, earnings ${pct(DIFFICULTIES[d].revenue)}, building ${pct(DIFFICULTIES[d].build)}, rivals' appetite for your roads ${pct(DIFFICULTIES[d].rivals)}, risk of exposure and suits ${pct(DIFFICULTIES[d].legal)}`}>
                {DIFFICULTIES[d].label}
              </button>
            ))}
          </div>
          <p className="quiet small">{DIFFICULTIES[difficulty].blurb}</p>
        </fieldset>
        <label className="check small" data-tip="You grow old and may die. Your heir carries on with the fortune, less death duties and the other children's portions. With no heir the game ends.">
          <input type="checkbox" checked={oldAge} onChange={(e) => setOldAge(e.target.checked)} /> Old Age and Heirs
        </label>
        {rules && (late || (mode !== 'own' && (rules.startYear ?? 0) > (rules.calendar ?? scenario.startYear))) && (
          <p className="quiet small sandbox-note" data-tip={late ? 'The barons play out the years before you arrive, which takes a few seconds.' : 'A baron of history is at his desk from the first. Make your own man to arrive late.'}>
            {late ? `You arrive in January ${rules.startYear}.` : `No head start for a baron of history.`}
          </p>
        )}
        <div className="modal-actions">
          {onCancel && <button className="secondary" onClick={onCancel}>Back</button>}
          <button className="primary" autoFocus disabled={busy || (mode === 'own' && !selectedFace)} onClick={begin}>
            {busy ? 'The barons are at work…' : mode === 'baron' ? `Play as ${chosen?.name ?? 'him'}` : 'Begin'}
          </button>
        </div>
      </div>
      {lifeOf && network && (
        <div className="modal-back" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) setLifeOf(null); }}>
          <div className="modal bio-modal" role="dialog" aria-modal="true" aria-labelledby="life-title">
            <button className="close" aria-label="Close" onClick={() => setLifeOf(null)}>×</button>
            <h2 id="life-title">History</h2>
            <HistoryPages network={network} scenario={scenario} life={lifeOf} />
          </div>
        </div>
      )}
    </div>
  );
}

