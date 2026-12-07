import type { ReactNode } from 'react';
import { Help, IconButton } from './Icons';
import { DARK_ARTS } from '../../sim/rail/darkArts';
import type { Maintenance } from '../../sim/rail/control';
import {
  attention, BUSINESS_LABEL, businessCost, businessLevel, candidates, CONDITIONS_LABEL, LEGAL_LABEL, legalCost, LEVER_VALUES, learnedSkill, leverHolder, MAX_POSTS, MORALE_START,
  POST_DUTY, POST_LABEL, POSTS, postsHeld, presidentTrait, SAFETY, SELF_FULL, SELF_SALARY, SEVERANCE, STOCK, takePostProblem, temperText,
  ageNow, VACANCY_TIP, yearsNow, type Executive,
  type Lever, type Post, type RollingStock, type Safety,
} from '../../sim/rail/executives';
import { routeMiles, type Network } from '../../sim/rail/network';
import { floatingDebt, operatingRatio, PAR, trailing, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Tile } from './FinanceTab';
import { relativeRate } from '../../sim/rail/rivals';
import { cur } from '../../sim/rail/money';
import { dividendTrouble } from '../../sim/rail/scrip';
import { plantOf } from '../../sim/rail/railGame';
import {
  asBudget, behind, BUDGETS, budgetCost, EQUIPMENT_LABEL, EQUIPMENT_PARTS, FACILITIES_LABEL, FACILITIES_PARTS, frontier, type Budget, type TechPart,
} from '../../sim/rail/technology';
import { behindWord } from './Plant';
import { WORKS_BUDGET_LABEL, worksBudgetLevel } from '../../sim/rail/worksOfficer';
import { worksBudgetNote } from './WorksAsk';
import { corruptible, OFFICER_TRAITS, sketch, upright, type OfficerTraitId } from '../../sim/rail/officerTraits';
import { cutDue, roadSchemes } from '../../sim/rail/complicity';

// The management tab: each officer's post, who holds it, and under it the
// choices that belong to the post. A vacant post's choices are yours.

type Act = (a: RailAction) => void;

const skillWord = (s: number) => (s >= 0.8 ? 'first rate' : s >= 0.6 ? 'able' : s >= 0.45 ? 'middling' : 'green');
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const pctOf = (x: number) => `${Math.round(x * 100)}%`;
const signedPct = (x: number) => (Math.abs(x) < 0.001 ? 'the going rate' : `${x > 0 ? '+' : '−'}${Math.round(Math.abs(x) * 100)}%`);
const nearest = (vals: number[], x: number) => vals.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
const UPKEEP_OF: Record<Maintenance, number> = { defer: -0.5, normal: 0, improve: 0.5 };

export function conditionWord(c: number): string {
  if (c >= 0.85) return 'first class';
  if (c >= 0.7) return 'in fair order';
  if (c >= 0.55) return 'worn';
  if (c >= 0.4) return 'run down';
  return 'dangerous';
}

export function moraleWord(m: number): string {
  if (m >= 0.8) return 'Devoted';
  if (m >= 0.6) return 'Content';
  if (m >= 0.45) return 'Grumbling';
  if (m >= 0.2) return 'Restless';
  return 'Bitter';
}

/** What a plant budget comes to a month, or saves, in words. */
function budgetNote(network: Network, game: RailGameState, railroad: string, kind: 'equipment' | 'facilities', budget: Budget, parts: TechPart[]): string {
  const rr = network.railroads.get(railroad);
  const tech = plantOf(game, railroad).tech;
  const catching = behind(tech, parts, game.year);
  const cost = budgetCost(kind, budget, rr ? routeMiles(rr) : 0, game.costLevel, catching);
  const state = parts.map((p) => `${p === 'shops' ? 'shops and stations' : p} ${tech[p].toFixed(1)} of ${frontier(p, game.year).toFixed(1)}, ${behindWord(frontier(p, game.year) - tech[p])}`).join('; ');
  const money = cost < 0 ? `Saves about ${formatDollars(-cost)} a month, and the plant runs down.` : cost > 0 ? `About ${formatDollars(cost)} a month above ordinary running costs.` : budget > 1 && !catching ? 'Nothing better to buy this year, so nothing extra is spent.' : 'Paid for in ordinary running costs.';
  return `${cap(state)}. ${money}`;
}

/** An officer's traits as small tags; what each does is in its tooltip. */
export function TraitTags({ traits }: { traits?: OfficerTraitId[] }) {
  if (!traits?.length) return null;
  return (
    <span className="officer-traits">
      {traits.map((t) => OFFICER_TRAITS[t] && <span key={t} className={`officer-trait${OFFICER_TRAITS[t].corrupt ? ' corrupt' : OFFICER_TRAITS[t].upright ? ' upright' : ''}`} data-tip={OFFICER_TRAITS[t].tip}>{OFFICER_TRAITS[t].label}</span>)}
    </span>
  );
}

/** Who a hired man is now: his age and years as they stand this year, and his traits. */
export const sketchNow = (e: Executive, year: number) => sketch({ age: ageNow(e, year), years: yearsNow(e, year), traits: e.traits });

/** Whether to cut the road's corruptible officers in on the back-room work. */
function CutThemIn({ game, railroad, act }: { game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const hired = Object.values(c.execs ?? {}).filter((e): e is Executive => !!e && !e.self);
  const crooked = hired.filter((e) => corruptible(e));
  const straight = hired.filter((e) => upright(e));
  if (!crooked.length && !straight.length && !c.officerCut) return null;
  const running = roadSchemes(game, railroad).length > 0;
  const due = cutDue(game, railroad);
  const tip = `Men who can be bought cover for the back-room work on this road (cooked books, rebates, construction contracts, a bought judge) and keep quiet, so long as they get a cut: half their salary again, from your own pocket, while it runs. Leave them out and they may sell what they know.${straight.length ? ` ${straight.map((e) => e.name).join(' and ')} will have no part in it, and may go to the papers.` : ''}`;
  return (
    <p className="small officer-cut">
      <label data-tip={tip}>
        <input type="checkbox" checked={!!c.officerCut} disabled={!crooked.length && !c.officerCut} onChange={(e) => act({ type: 'setOfficerCut', railroad, on: e.target.checked })} /> Cut them in
      </label>
      {c.officerCut && running && due > 0 && <span className="quiet"> {formatDollars(due)} a month</span>}
      {c.cutUnpaid && <span className="down"> unpaid</span>}
    </p>
  );
}

export function Officers({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const held = postsHeld(game).length;
  return (
    <div className="executives officers">
      <ManagementTiles game={game} railroad={railroad} />
      <h3 data-tip="Hire a man for a post and he makes its choices by his own lights; overrule him too often and he resigns. Leave it vacant and the choices are yours, with no skill behind them. Or take the post yourself and learn the job.">Officers<Help topic="officers" /></h3>
      {POSTS.map((post) => <OfficerPost key={post} network={network} game={game} railroad={railroad} post={post} act={act} />)}
      <CutThemIn game={game} railroad={railroad} act={act} />
      {c.execs && Object.keys(c.execs).length > 0 && (
        <p className="quiet small">Salaries: {formatDollars(Object.values(c.execs).reduce((s, e) => s + e.salary, 0))} a year, paid by the company.</p>
      )}
      {held > 0 && (
        <p className="small">
          You hold {held} post{held === 1 ? '' : 's'} across your roads{held >= MAX_POSTS ? ', as many as you can' : ''}.
          {attention(held) < 1 ? <span className="down"> Your attention is spread thin: you bring {Math.round(attention(held) * 100)}% of your skill to each.</span> : held === SELF_FULL ? ' One more and your attention starts to spread thin.' : ''}
        </p>
      )}
    </div>
  );
}

/** One post: its holder in the heading, and its choices when opened. */
function OfficerPost({ network, game, railroad, post, act }: { network: Network; game: RailGameState; railroad: string; post: Post; act: Act }) {
  const c = game.companies[railroad]!;
  const e = c.execs?.[post];
  const who = e?.self ? 'you' : e ? e.name : 'vacant';
  return (
    <details className="officer">
      <summary>
        <strong data-tip={POST_DUTY[post]}>{POST_LABEL[post]}</strong>
        <span className={e ? '' : 'quiet down'} data-tip={e ? (e.self ? undefined : sketchNow(e, game.year)) : VACANCY_TIP[post]}>{who}</span>
        {e && <span className="quiet small">{cap(skillWord(e.skill))}, {formatDollars(e.salary)} a year</span>}
        {e && !e.self && <TraitTags traits={e.traits} />}
        {e && !e.self && e.patience <= 1 && <span className="small down">close to resigning</span>}
      </summary>
      <div className="officer-body">
        <Holding game={game} railroad={railroad} post={post} act={act} />
        {post === 'president' && <PresidentChoices game={game} railroad={railroad} act={act} />}
        {post === 'superintendent' && <SuperintendentChoices network={network} game={game} railroad={railroad} act={act} />}
        {post === 'engineer' && <EngineerChoices network={network} game={game} railroad={railroad} act={act} />}
        {post === 'treasurer' && <TreasurerNotes game={game} railroad={railroad} />}
        {post === 'counsel' && <CounselChoices network={network} game={game} railroad={railroad} act={act} />}
      </div>
    </details>
  );
}

/** Who holds the post, and the means to change that. */
function Holding({ game, railroad, post, act }: { game: RailGameState; railroad: string; post: Post; act: Act }) {
  const c = game.companies[railroad]!;
  const e = c.execs?.[post];
  if (e?.self) {
    const learned = learnedSkill(game, post);
    return (
      <div className="holding">
        <p className="quiet small">You hold the post: {skillWord(e.skill)}{skillWord(e.skill) !== skillWord(learned) ? ` (${skillWord(learned)} with your full attention)` : ''}, drawing {formatDollars(e.salary)} a year. {game.experience?.[post] ?? 0} months in the job.</p>
        <button className="link small" onClick={() => act({ type: 'fire', railroad, post })}>Step down</button>
      </div>
    );
  }
  if (e) {
    const trait = post === 'president' ? presidentTrait(e).text : '';
    return (
      <div className="holding">
        <p className="quiet small">{sketchNow(e, game.year)} {temperText(post, e.temper)} {trait}</p>
        <IconButton icon="fire" className="quiet-btn" label={`Dismiss ${e.name}`} tip={`Dismiss him, paying ${formatDollars(e.salary * SEVERANCE)} severance`} onClick={() => act({ type: 'fire', railroad, post })} />
      </div>
    );
  }
  const why = takePostProblem(game, railroad, post);
  return (
    <div className="holding vacant">
      <div className="pool-actions">
        <button className="link small" disabled={!!why} data-tip={why ?? undefined} onClick={() => act({ type: 'takePost', railroad, post })}>Take it yourself</button>
        <span className="quiet small">{formatDollars(SELF_SALARY[post])} a year; you would start {skillWord(learnedSkill(game, post) * attention(postsHeld(game).length + 1))}</span>
      </div>
      <ul className="plain candidates">
        {candidates(game, railroad, post).map((k, i) => (
          <li key={i}>
            <span className="small"><span data-tip={sketch(k)}>{k.name}, {k.age}</span>, {skillWord(k.skill)}, {formatDollars(k.salary)} a year. <TraitTags traits={k.traits} /> <span className="quiet">{temperText(post, k.temper)}{post === 'president' ? ` ${presidentTrait(k).text}` : ''}</span></span>
            <IconButton icon="hire" label={`Hire ${k.name}`} tip={`Hire him at ${formatDollars(k.salary)} a year`} onClick={() => act({ type: 'hire', railroad, post, candidate: i })} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A labelled choice, with who sets it under it. */
function Choice({ label, tip, children, game, railroad, lever, act, note }: { label: string; tip: string; children: ReactNode; game: RailGameState; railroad: string; lever: Lever; act: Act; note?: ReactNode }) {
  return (
    <div className="choice">
      <label className="desk-row"><span data-tip={tip}>{label}</span>{children}</label>
      <Holder game={game} railroad={railroad} lever={lever} act={act} />
      {note && <p className="quiet small">{note}</p>}
    </div>
  );
}

/** Who sets this lever: you, or the officer who holds it, with a way to hand it back. */
function Holder({ game, railroad, lever, act }: { game: RailGameState; railroad: string; lever: Lever; act: Act }) {
  const c = game.companies[railroad]!;
  const holder = leverHolder(c, lever);
  if (holder) {
    if (lever === 'business') return <p className="holder small">Set by {holder.name}, and his own affair: only dismissing him will change it.</p>;
    return <p className="holder small">Set by {holder.name}. Change it to overrule him.</p>;
  }
  if ((c.overrides ?? []).includes(lever)) {
    return <p className="holder small">You have overruled your officer here. <button className="link small" onClick={() => act({ type: 'handBack', railroad, lever })}>Hand it back</button></p>;
  }
  return null;
}

const set = (act: Act, railroad: string, lever: Lever) => (value: number) => act({ type: 'setLever', railroad, lever, value });

/** What the public makes of a dividend rate, for the menu. */
function troubleWord(rate: number): string {
  const t = dividendTrouble(rate);
  return t.mood >= 0.06 ? ', and the Grange cries plunder' : t.mood > 0 ? ', and the legislatures hear of it' : t.heat > 0 ? ', and the papers notice' : '';
}

function PresidentChoices({ game, railroad, act }: { game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const rates = LEVER_VALUES.rates!;
  const payouts = LEVER_VALUES.payout!;
  const par = PAR;
  const rate = c.parRate ?? nearest(payouts, c.dividend / par);
  const eps = trailing(c.results, 12).net / c.shares;
  const pres = c.execs?.president;
  const hired = !!pres && !pres.self;
  const level = businessLevel(c);
  return (
    <>
      <Choice label="Rates" tip="Lower rates win traffic from competing routes; higher rates earn more on what you keep. Rates across the country drift down about 3% a year." game={game} railroad={railroad} lever="rates" act={act}>
        <select value={nearest(rates, relativeRate(game, railroad))} onChange={(e) => set(act, railroad, 'rates')(Number(e.target.value))}>
          {rates.map((r) => <option key={r} value={r}>{pctOf(r)} of the standard tariff</option>)}
        </select>
      </Choice>
      <Choice label="Dividend" tip={`Declared as a yearly rate on the ${cur()}100 face of each share, half paid after June and half after December. A split is a stock dividend: every new certificate still says ${cur()}100, so the same rate pays out on more shares. Over 10% the farmers' papers take notice; over 12% the Grange carries it to the legislatures where the road runs, and 15% brings talk of a rate commission. A passed dividend lowers the share price and the public's loyalty at the next meeting.`} game={game} railroad={railroad} lever="payout" act={act}
        note={<>The last twelve months earned {eps >= 0 ? `${cur()}${eps.toFixed(2)}` : `−${cur()}${Math.abs(eps).toFixed(2)}`} a share, {pctOf(Math.max(0, eps) / par)} on par. {rate * par > eps && rate > 0 ? <span className="down">This rate pays out more than the road earns.</span> : ''}</>}>
        <select value={rate} onChange={(e) => set(act, railroad, 'payout')(Number(e.target.value))}>
          {payouts.map((p) => <option key={p} value={p}>{p === 0 ? 'Pass the dividend' : `${Math.round(p * 100)}% a year on par, ${cur()}${(p * par).toFixed(2)} a share a year${troubleWord(p)}`}</option>)}
        </select>
      </Choice>
      <Choice label="Drumming up business" tip="Agents, calls on shippers, excursions and advertising. Each step brings more traffic, the more so under an able president, and costs more. A hired president spends as his nature tells him." game={game} railroad={railroad} lever="business" act={act}
        note={level > 0 ? `About ${formatDollars(businessCost(c))} a month.` : undefined}>
        {hired ? <span className="value">{BUSINESS_LABEL[level]}</span> : (
          <select value={level} onChange={(e) => set(act, railroad, 'business')(Number(e.target.value))}>
            {LEVER_VALUES.business!.map((b) => <option key={b} value={b}>{BUSINESS_LABEL[b]}</option>)}
          </select>
        )}
      </Choice>
      <Choice label="Aid from the towns" tip="The president travels the line of each new road, at about $1,500 a month a line, asking town meetings to vote bonds. An able man, and a politician most of all, brings home more of them. Without a president no one goes." game={game} railroad={railroad} lever="aid" act={act}>
        <input type="checkbox" disabled={!pres} checked={!!pres && c.aid !== false} onChange={(e) => set(act, railroad, 'aid')(e.target.checked ? 1 : 0)} />
      </Choice>
    </>
  );
}

function SuperintendentChoices({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const morale = c.morale ?? MORALE_START;
  return (
    <>
      <p className="small">The men: <strong className={morale < 0.45 ? 'down' : ''}>{moraleWord(morale)}</strong>{(c.strike ?? 0) > 0 && <strong className="down"> and on strike</strong>}. <span className="quiet">The rest of the men's terms are under Labor Relations.</span></p>
      <ScaleChoices game={game} railroad={railroad} act={act} />
      <Choice label="Rolling stock" tip="Short of cars, shippers go elsewhere; plenty costs more to keep. An able superintendent has the cars where the traffic will be, grain cars in the harvest above all; a poor one misses it." game={game} railroad={railroad} lever="stock" act={act}>
        <select value={c.stock ?? 'normal'} onChange={(e) => act({ type: 'setStock', railroad, stock: e.target.value as RollingStock })}>
          {(Object.keys(STOCK) as RollingStock[]).map((k) => <option key={k} value={k}>{STOCK[k].label}</option>)}
        </select>
      </Choice>
      <Choice label="New engines and cars" tip="Replacing engines and cars as they wear out is part of ordinary running costs, and slowly brings in the new models. Patching up the old ones saves money while the road falls behind; buying ahead catches up with the builders. Newer engines and bigger cars carry more on the same track, run farther between changes and burn less coal; shippers prefer them, and the men hate the old link-and-pin couplers." game={game} railroad={railroad} lever="equipment" act={act}
        note={budgetNote(network, game, railroad, 'equipment', asBudget(c.equipment), EQUIPMENT_PARTS)}>
        <select value={asBudget(c.equipment)} onChange={(e) => set(act, railroad, 'equipment')(Number(e.target.value))}>
          {BUDGETS.map((b) => <option key={b} value={b}>{EQUIPMENT_LABEL[b]}</option>)}
        </select>
      </Choice>
    </>
  );
}

/** The general wage scale and working conditions: the superintendent's levers, shown under him and on the Labor tab. */
function ScaleChoices({ game, railroad, act }: { game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const wage = c.wageLevel ?? (c.wages === 'cut' ? -0.2 : 0);
  return (
    <>
      <Choice label="Wages" tip="Against the going rate. Wages are two fifths of running costs. A cut saves money at once and the men feel it at once." game={game} railroad={railroad} lever="wages" act={act}>
        <select value={nearest(LEVER_VALUES.wages!, wage)} onChange={(e) => set(act, railroad, 'wages')(Number(e.target.value))}>
          {LEVER_VALUES.wages!.map((w) => <option key={w} value={w}>{signedPct(w)}</option>)}
        </select>
      </Choice>
      <Choice label="Working conditions" tip="Hours, rest, housing and how the foremen treat the men. Harsh conditions are cheap but the men grow bitter: strikes, sabotage, and in the end no one will hire on. The best are costly but the road runs smoothly. The men's temper sinks quickly when conditions worsen and mends slowly." game={game} railroad={railroad} lever="conditions" act={act}>
        <select value={c.conditions ?? 0} onChange={(e) => set(act, railroad, 'conditions')(Number(e.target.value))}>
          {LEVER_VALUES.conditions!.map((k) => <option key={k} value={k}>{CONDITIONS_LABEL[k]}</option>)}
        </select>
      </Choice>
    </>
  );
}

/**
 * The men's temper, the general wage scale and conditions, and a strike if
 * there is one. The scale and conditions are the superintendent's levers, so
 * they still say who sets them; they show both under him and on the Labor tab.
 */
export function MenAndScale({ game, railroad, act }: { game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const morale = c.morale ?? MORALE_START;
  const sup = c.execs?.superintendent;
  return (
    <div className="officers men-and-scale">
      <p className="small">The men: <strong className={morale < 0.45 ? 'down' : ''}>{moraleWord(morale)}</strong> <span className="quiet">({Math.round(morale * 100)} out of 100)</span></p>
      {(c.strike ?? 0) > 0 && (
        <div className="strike">
          <p className="small down"><strong>The men are on strike.</strong> Trains run at a third of normal until it ends.</p>
          <div className="pool-actions">
            <button className="secondary danger" disabled={game.cash < DARK_ARTS.breakStrike.cash} data-tip={game.cash < DARK_ARTS.breakStrike.cash ? `You need ${formatDollars(DARK_ARTS.breakStrike.cash)} in cash` : 'The strike ends at once, and the papers hear of it'} onClick={() => act({ type: 'breakStrike', railroad })}>Send in Pinkertons ({formatDollars(DARK_ARTS.breakStrike.cash)}, notoriety +{DARK_ARTS.breakStrike.notoriety})</button>
            <button className="secondary" onClick={() => set(act, railroad, 'wages')(0)}>Restore the wages</button>
          </div>
        </div>
      )}
      <h4>The general scale{sup ? <span className="quiet small"> · the superintendent's</span> : null}</h4>
      <ScaleChoices game={game} railroad={railroad} act={act} />
    </div>
  );
}

function EngineerChoices({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const level = c.upkeepLevel ?? UPKEEP_OF[c.maintenance];
  return (
    <>
      <p className="small">Track and engines: <strong>{conditionWord(c.condition)}</strong> <span className="quiet">({Math.round(c.condition * 100)} out of 100)</span></p>
      <Choice label="Maintenance" tip="100% holds the track and engines as they are. Less and they wear, badly at 50%; more and they improve, faster the more is spent. Worn track costs more to run and wrecks more trains." game={game} railroad={railroad} lever="maintenance" act={act}>
        <select value={nearest(LEVER_VALUES.maintenance!, level)} onChange={(e) => set(act, railroad, 'maintenance')(Number(e.target.value))}>
          {LEVER_VALUES.maintenance!.map((m) => <option key={m} value={m}>{pctOf(1 + m)} of what holds the road</option>)}
        </select>
      </Choice>
      <Choice label="Safety" tip="Brakes, signals and watchmen. Spend less and there are more derailments and more men hurt, and more suits for damages. Air brakes and block signals cut wrecks by more than half." game={game} railroad={railroad} lever="safety" act={act}>
        <select value={c.safety ?? 'standard'} onChange={(e) => act({ type: 'setSafety', railroad, safety: e.target.value as Safety })}>
          {(Object.keys(SAFETY) as Safety[]).map((k) => <option key={k} value={k}>{SAFETY[k].label}</option>)}
        </select>
      </Choice>
      <Choice label="Shops and stations" tip="Engine houses, repair shops, coaling and water stations, the telegraph and the yards. Better ones let the road run more trains and work its engines over longer divisions. Keeping them up is part of ordinary running costs; making do saves money while they fall behind." game={game} railroad={railroad} lever="facilities" act={act}
        note={budgetNote(network, game, railroad, 'facilities', asBudget(c.facilities), FACILITIES_PARTS)}>
        <select value={asBudget(c.facilities)} onChange={(e) => set(act, railroad, 'facilities')(Number(e.target.value))}>
          {BUDGETS.map((b) => <option key={b} value={b}>{FACILITIES_LABEL[b]}</option>)}
        </select>
      </Choice>
      <Choice label="Works along the line" tip="Union stations, grain elevators, docks, collieries, yards and company cottages, each built in one city. Within this budget the engineers find the works that pay for themselves and let the contracts; anything bigger comes to you to fund or put off. Yards and cottages do the same good in any city, so there is no need to choose one." game={game} railroad={railroad} lever="works" act={act}
        note={worksBudgetNote(game, railroad)}>
        <select value={worksBudgetLevel(c)} onChange={(e) => set(act, railroad, 'works')(Number(e.target.value))}>
          {LEVER_VALUES.works!.map((b) => <option key={b} value={b}>{WORKS_BUDGET_LABEL[b]}</option>)}
        </select>
      </Choice>
    </>
  );
}

function TreasurerNotes({ game, railroad }: { game: RailGameState; railroad: string }) {
  const c = game.companies[railroad]!;
  const tre = c.execs?.treasurer;
  const debt = floatingDebt(c);
  return (
    <p className="quiet small">
      {debt > 0 ? `${formatDollars(debt)} of floating debt${c.redMonths ? `, ${c.redMonths} month${c.redMonths === 1 ? '' : 's'} in the red` : ''}. ` : `${formatDollars(c.treasury)} in the treasury. `}
      {tre && !tre.self ? `${tre.name} will borrow on three-year notes after three months in the red, and tells you at the year's end if dear bonds can be called in.` : 'With no treasurer, borrowing and calling in bonds are left to you, under Finances.'}
    </p>
  );
}

function CounselChoices({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const rr = network.railroads.get(railroad);
  const level = c.legal ?? 0;
  return (
    <Choice label="Legal budget" tip="Retainers, defence and keeping to the statutes. A lean budget saves the fees but loses more cases, pays more in claims and runs foul of state laws; an ample one wins more and settles cheaper. Counsel does best with a lobbyist in the capitals." game={game} railroad={railroad} lever="legal" act={act}
      note={rr ? `${formatDollars(legalCost(c, routeMiles(rr)))} a month.` : undefined}>
      <select value={level} onChange={(e) => set(act, railroad, 'legal')(Number(e.target.value))}>
        {LEVER_VALUES.legal!.map((l) => <option key={l} value={l}>{LEGAL_LABEL[l]}</option>)}
      </select>
    </Choice>
  );
}

/** The road's running at a glance, in the finance tab's tiles. */
function ManagementTiles({ game, railroad }: { game: RailGameState; railroad: string }) {
  const c = game.companies[railroad]!;
  const morale = c.morale ?? MORALE_START;
  const filled = POSTS.filter((p) => c.execs?.[p]).length;
  const salaries = Object.values(c.execs ?? {}).reduce((s, e) => s + e.salary, 0);
  const wage = c.wageLevel ?? (c.wages === 'cut' ? -0.2 : 0);
  const upkeep = c.upkeepLevel ?? UPKEEP_OF[c.maintenance];
  const tech = plantOf(game, railroad).tech;
  return (
    <>
      <h3>The Road at a Glance</h3>
      <dl className="fin-tiles">
        <Tile label="Officers" value={`${filled} of ${POSTS.length} posts`} tone={filled < POSTS.length ? 'down' : undefined} sub={salaries > 0 ? `${formatDollarsCompact(salaries)} a year` : 'No salaries'} tip={filled < POSTS.length ? `Empty offices cost the road: ${POSTS.filter((p) => !c.execs?.[p]).map((p) => VACANCY_TIP[p]).join(' ')}` : undefined} />
        <Tile label="Share price" value={`${cur()}${c.price.toFixed(2)}`} sub={`Par ${cur()}${PAR}`} />
        <Tile label="Dividend" value={c.dividend > 0 ? `${cur()}${c.dividend.toFixed(2)}` : 'None'} sub={c.parRate !== undefined ? `Set at ${pctOf(c.parRate)} on par` : `Pays out ${pctOf(c.payout)} of earnings`} />
        <Tile label="Operating ratio" value={formatPct(operatingRatio(c.results), 0)} sub="Expenses to gross" />
        <Tile label="Rates" value={`${Math.round(relativeRate(game, railroad) * 100)}%`} sub="Of the standard tariff" />
        <Tile label="The men" value={(c.strike ?? 0) > 0 ? 'On strike' : moraleWord(morale)} tone={(c.strike ?? 0) > 0 || morale < 0.45 ? 'down' : undefined} sub={`Wages ${signedPct(wage)}`} />
        <Tile label="Track and engines" value={cap(conditionWord(c.condition))} tone={c.condition < 0.55 ? 'down' : undefined} sub={`${Math.round(c.condition * 100)} of 100, upkeep ${pctOf(1 + upkeep)}; engines ${behindWord(frontier('engines', game.year) - tech.engines)}`} />
      </dl>
    </>
  );
}
