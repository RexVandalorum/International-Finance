import { usualCoupon } from './creditRule';
import { interestLevel } from './regionMarkets';
import { JAPANESE_CLAIMS } from './japaneseWords';
import { officerPortrait } from './npcPortraits';
import { isFever, inNation } from './era';
import { pledge, pledgeSize } from './pledges';
import { PLAYER } from './control';
import { laborClaimFactor } from './labor';
import { businessCost, counselWorth, executive, hash, legalCost, legalRisk, presidentTrait, wreckFactor } from './executives';
import { fx } from './officerTraits';
import { routeMiles } from './network';
import { bankOffers, floatingDebt, railStep, trailing, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';

// What the officers do off their own bat each month, beyond setting their
// levers: the president works the towns along a new line for aid, the
// treasurer borrows when the till has been empty too long (and may empty it
// himself), and counsel deals with the small claims every railroad collects.
// Their luck is drawn from the game's seed and the date, not the running dice,
// so a month's other chances fall as they would have.

/** Months in the red before the treasurer goes to the bankers. */
export const RED_MONTHS = 3;
/** Monthly chance at most that a treasurer helps himself. */
export const EMBEZZLE_CHANCE = 0.012;
/** Monthly chance of a small claim against a working road. */
export const CLAIM_CHANCE = 0.12;

const AMERICAN_CLAIMS = [
  'a brakeman who lost a hand coupling cars',
  'a farmer whose cattle were killed on the line',
  'a shipper whose goods were spoiled in a yard',
  'a passenger hurt when a car left the rails',
  'a widow whose husband was run down at a crossing',
  'a merchant whose warehouse caught fire from an engine\'s sparks',
];
const GERMAN_CLAIMS = [
  'a porter who lost a hand coupling wagons',
  'a peasant whose sheep were killed on the line',
  'a merchant whose sugar was spoiled in a siding',
  'a passenger hurt when a carriage left the rails',
  'a widow whose husband was run down at a level crossing',
  'a landowner whose pine woods caught fire from an engine\'s sparks',
  'a carter put out of business by the line, and his four partners',
  'a miller whose stream the embankment has turned',
];
const BRITISH_CLAIMS = [
  'a porter who lost a hand coupling wagons',
  'a farmer whose sheep were killed on the line',
  'a merchant whose goods were spoiled in a siding',
  'a passenger hurt when a carriage left the rails',
  'a widow whose husband was run down at a level crossing',
  'a farmer whose ricks caught fire from an engine\'s sparks',
];

const money = (n: number) => `${coin(n)}`;

/** A number from 0 to 1 that depends only on the game, the road, the month and what is asked. */
function luck(state: RailGameState, id: string, what: string): number {
  return hash(`${state.seed}|${id}|${state.year}|${state.month}|${what}`);
}

/** The road is losing money fast enough to empty the treasury within two months. */
function draining(c: CompanyState): boolean {
  if (c.treasury <= 0 || c.results.length < 3) return false;
  const loss = -trailing(c.results, 3).net / 3;
  return loss > 0 && c.treasury < loss * 2;
}

/** Aid a town votes for a line the president asks it to back. */
export function townAid(population: number): number {
  return Math.round(Math.max(20_000, Math.min(250_000, population * 2)) / 5000) * 5000;
}

/** How likely a treasurer is to rob the safe this month: sharp men and poor ones more than careful and able ones. */
export function embezzleChance(c: CompanyState): number {
  const e = executive(c, 'treasurer');
  if (!e || e.self || c.treasury < 50_000) return 0;
  return EMBEZZLE_CHANCE * (e.temper === 'sharp' ? 1 : 0.35) * (1.2 - e.skill) * fx(e, 'honesty');
}

/** The officers' own doings for the month. Mutates the state. */
export function officersMonth(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    c.redMonths = c.treasury < 0 ? (c.redMonths ?? 0) + 1 : 0;
    if (!c.redMonths) delete c.redMonths;
    if (c.controller !== PLAYER || c.receivership > 0) continue;
    const rr = network.railroads.get(id);
    if (!rr) continue;

    // Business drummed up where you set it yourself; a hired president pays his own way in executivesMonth.
    const pres = executive(c, 'president');
    if (!pres || pres.self) {
      const spent = businessCost(c);
      if (spent > 0) c.treasury -= spent;
    }

    // The president and the towns: he travels at the road's cost, and does not always come home with bonds.
    if (pres && c.aid !== false && state.creditCrunch <= 0) {
      const trait = pres.self ? undefined : presidentTrait(pres).trait;
      const odds = pres.skill * 0.2 * (trait === 'politician' ? 1.5 : trait === 'showman' ? 1.2 : 1) * (pres.self ? 1 : fx(pres, 'aid'));
      for (const p of state.projects) {
        if (p.railroad !== id || p.stage !== 'building' || p.held || p.upgrade || p.townAid) continue;
        const town = network.cities.get(p.to) ?? network.cities.get(p.from);
        if (!town) continue;
        // Travel, dinners and the local paper.
        c.treasury -= 1_500;
        if (luck(state, id, `aid-${p.id}`) >= odds) continue;
        const aid = townAid(town.population);
        p.townAid = true;
        // In the fever years a town's vote is a promise, paid in over a year, if at all.
        if (isFever(state.scenarioId)) {
          pledge(state, id, town.name, Math.round(pledgeSize(town.population) / 1000) * 1000);
          news.push({ kind: 'building', railroad: id, text: `${pres.self ? 'You go' : `${pres.name} goes`} before the town meeting at ${town.name}, which had turned the ${rr.short} down, and talks it round. It votes ${money(pledgeSize(town.population))} in bonds, to be paid in over the year.` });
          continue;
        }
        c.treasury += aid;
        news.push({ kind: 'building', railroad: id, text: `${pres.self ? 'You go' : `${pres.name} goes`} before the town meeting at ${town.name}, and it votes ${money(aid)} in bonds to bring the ${rr.short} there. The money goes into the treasury.` });
      }
    }

    // The legal budget: retainers paid, or the risk of running foul of the law.
    c.treasury -= legalCost(c, routeMiles(rr));
    if ((c.legal ?? 0) < 0 && rr.segments.length && luck(state, id, 'compliance') < 0.03) {
      const fine = Math.round((5_000 + luck(state, id, 'compliance-fine') * 20_000) / 500) * 500;
      c.treasury -= fine;
      news.push({ kind: 'politics', railroad: id, text: `With no lawyer watching the statutes, your ${rr.short} runs foul of a state law on fencing and crossings and is fined ${money(fine)}.` });
    }

    // Other officers with their hands in the till, and a treasurer who may catch them.
    for (const post of ['superintendent', 'engineer'] as const) {
      const e = executive(c, post);
      if (!e || e.self || c.treasury < 30_000) continue;
      const crooked = e.temper === 'hard-driver' || e.temper === 'skimper' ? 1 : 0.4;
      if (luck(state, id, `pad-${post}`) >= 0.006 * crooked * (1.2 - e.skill) * fx(e, 'honesty')) continue;
      const taken = Math.round((5_000 + luck(state, id, `pad-${post}-size`) * 25_000) / 500) * 500;
      const tre = executive(c, 'treasurer');
      const eye = tre ? (tre.self ? tre.skill : Math.min(0.95, tre.skill * (tre.temper === 'cautious' ? 1 : 0.6) * fx(tre, 'eye'))) : 0;
      if (luck(state, id, `caught-${post}`) < eye) {
        delete c.execs![post];
        news.push({ pop: 'embezzled', kind: 'scandal', railroad: id, subjectPortrait:officerPortrait(e), text: `${tre!.self ? 'Going over the books, you find' : `${tre!.name}, going over the books, finds`} that ${e.name} has been padding the ${post === 'engineer' ? 'repair' : 'payroll'} accounts of your ${rr.short}. The ${money(taken)} is recovered and he is dismissed.` });
      } else {
        c.treasury -= taken;
      }
    }

    // The treasurer and the bankers.
    const tre = executive(c, 'treasurer');
    if (tre && !tre.self) {
      if (luck(state, id, 'safe') < embezzleChance(c)) {
        const taken = Math.round(Math.min(c.treasury * 0.25, 40_000 + c.treasury * 0.1) / 1000) * 1000;
        c.treasury -= taken;
        delete c.execs!.treasurer;
        c.price = Math.max(2, Math.round(c.price * 0.95 * 8) / 8);
        news.push({ pop: 'embezzled', kind: 'scandal', railroad: id, subjectPortrait: officerPortrait(tre), text: `${tre.name}, treasurer of your ${rr.short}, is gone, and ${money(taken)} of the company's money with him. He was last seen boarding a steamer for ${inNation(state.scenarioId, 'Montreal', 'Boulogne', 'New York', 'Shanghai')}. The post is vacant.` });
      } else if ((c.redMonths ?? 0) > RED_MONTHS || draining(c)) {
        // Enough to clear the floating debt and leave a little in the till; or, with the till draining, six months' losses.
        const early = (c.redMonths ?? 0) <= RED_MONTHS;
        const need = early
          ? Math.ceil((-trailing(c.results, 3).net * 2 + 50_000) / 100_000) * 100_000
          : Math.ceil((floatingDebt(c) * 1.15 + 50_000) / 100_000) * 100_000;
        const best = bankOffers(state, id, need).filter((o) => o.offer).sort((a, b) => a.offer!.rate - b.offer!.rate)[0];
        if (best) {
          const after = railStep(state, { type: 'issueBonds', railroad: id, amount: need, bank: best.bank.id });
          const nc = after.companies[id]!;
          Object.assign(c, { treasury: nc.treasury, bonds: nc.bonds, bondInterest: nc.bondInterest, constructionBonds: nc.constructionBonds, issues: nc.issues });
          // Short-term notes: due in three years, to be paid off or renewed when times are better.
          const note = c.issues?.at(-1);
          if (note) note.year = state.year + 3;
          delete c.redMonths;
          news.push({ kind: 'finance', railroad: id, text: `${tre.name} ${early ? `sees the ${rr.short}'s cash running out within two months and goes to the bankers before it does` : `has had the ${rr.short} in the red for ${RED_MONTHS} months and goes to the bankers`}, for ${money(need)} of three-year notes through ${best.bank.name} at ${(best.offer!.rate * 100).toFixed(1)}%.` });
        } else if (c.redMonths === RED_MONTHS + 1) {
          news.push({ kind: 'finance', railroad: id, text: `${tre.name} tries to sell bonds to clear the ${rr.short}'s floating debt, but no house will take them on its earnings.` });
        }
      } else if (state.month === 12 && c.issues?.length) {
        // With money to spare at the year's end he calls in the most costly bonds.
        const reserve = 300_000 + c.bondInterest;
        const i = c.issues.reduce((best, x, k) => (x.rate > c.issues![best]!.rate ? k : best), 0);
        const issue = c.issues[i]!;
        const amount = Math.floor(Math.min(issue.amount, (c.treasury - reserve) / 2.1) / 10_000) * 10_000;
        if (issue.rate >= usualCoupon(interestLevel(state)) && amount >= 50_000) {
          news.push({ kind: 'advice', tab: 'railroads', railroad: id, text: `${tre.name} recommends calling in ${money(amount)} of the ${rr.short}'s ${(issue.rate * 100).toFixed(1)}% bonds from the cash in hand, which would save ${money(amount * issue.rate)} a year in interest. The bond ledger is under the road's Finances.` });
        }
      }
    }

    // Counsel and the small claims.
    if (rr.segments.length && luck(state, id, 'claim') < CLAIM_CHANCE * Math.max(0.5, wreckFactor(c)) * legalRisk(c) * laborClaimFactor(c)) {
      const worth = counselWorth(state, c);
      const CLAIMS = inNation(state.scenarioId, AMERICAN_CLAIMS, BRITISH_CLAIMS, GERMAN_CLAIMS, JAPANESE_CLAIMS);
      const who = CLAIMS[Math.floor(luck(state, id, 'claimant') * CLAIMS.length)]!;
      const asked = Math.round((3_000 + luck(state, id, 'claim-size') * 22_000) / 500) * 500;
      const law = executive(c, 'counsel');
      if (law && luck(state, id, 'claim-headed-off') < worth * 1.2) continue;
      const paid = Math.round((asked * (1 - worth * 0.8) * Math.min(1.3, legalRisk(c))) / 100) * 100;
      c.treasury -= paid;
      news.push({
        kind: 'event', railroad: id,
        text: law
          ? `${law.self ? 'You settle' : `${law.name} settles`} with ${who} on your ${rr.short} for ${money(paid)}, though ${money(asked)} was asked.`
          : `Your ${rr.short} has no counsel, and pays ${money(paid)} in full to ${who}.`,
      });
    }

    // Counsel whittles at the big suits while they wait for trial.
    const worth = counselWorth(state, c);
    if (worth > 0) {
      for (const s of state.legal?.suits ?? []) {
        if (s.railroad !== id || s.months <= 1) continue;
        s.damages = Math.round((s.damages * (1 - worth * 0.04)) / 1000) * 1000;
      }
    }
  }
}
