import { retireBonds } from './banks';
import { PLAYER } from './control';
import { counselWorth, executive, hash } from './executives';
import { bankOffers, floatingDebt, railStep, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';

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

const CLAIMS = [
  'a brakeman who lost a hand coupling cars',
  'a farmer whose cattle were killed on the line',
  'a shipper whose goods were spoiled in a yard',
  'a passenger hurt when a car left the rails',
  'a widow whose husband was run down at a crossing',
  'a merchant whose warehouse caught fire from an engine\'s sparks',
];

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/** A number from 0 to 1 that depends only on the game, the road, the month and what is asked. */
function luck(state: RailGameState, id: string, what: string): number {
  return hash(`${state.seed}|${id}|${state.year}|${state.month}|${what}`);
}

/** Aid a town votes for a line the president asks it to back. */
export function townAid(population: number): number {
  return Math.round(Math.max(20_000, Math.min(250_000, population * 2)) / 5000) * 5000;
}

/** How likely a treasurer is to rob the safe this month: sharp men and poor ones more than careful and able ones. */
export function embezzleChance(c: CompanyState): number {
  const e = executive(c, 'treasurer');
  if (!e || e.self || c.treasury < 50_000) return 0;
  return EMBEZZLE_CHANCE * (e.temper === 'sharp' ? 1 : 0.35) * (1.2 - e.skill);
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

    // The president and the towns.
    const pres = executive(c, 'president');
    if (pres && state.creditCrunch <= 0) {
      for (const p of state.projects) {
        if (p.railroad !== id || p.stage !== 'building' || p.upgrade || p.townAid) continue;
        if (luck(state, id, `aid-${p.id}`) >= pres.skill * 0.2) continue;
        const town = network.cities.get(p.to) ?? network.cities.get(p.from);
        if (!town) continue;
        const aid = townAid(town.population);
        c.treasury += aid;
        p.townAid = true;
        news.push({ kind: 'building', railroad: id, text: `${pres.self ? 'You go' : `${pres.name} goes`} before the town meeting at ${town.name}, and it votes ${money(aid)} in bonds to bring the ${rr.short} there. The money goes into the treasury.` });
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
        news.push({ kind: 'scandal', railroad: id, text: `${tre.name}, treasurer of your ${rr.short}, is gone, and ${money(taken)} of the company's money with him. He was last seen boarding a steamer for Montreal. The post is vacant.` });
      } else if ((c.redMonths ?? 0) > RED_MONTHS) {
        // Enough to clear the floating debt and leave a little in the till.
        const need = Math.ceil((floatingDebt(c) * 1.15 + 50_000) / 100_000) * 100_000;
        const best = bankOffers(state, id, need).filter((o) => o.offer).sort((a, b) => a.offer!.rate - b.offer!.rate)[0];
        if (best) {
          const after = railStep(state, { type: 'issueBonds', railroad: id, amount: need, bank: best.bank.id });
          const nc = after.companies[id]!;
          Object.assign(c, { treasury: nc.treasury, bonds: nc.bonds, bondInterest: nc.bondInterest, constructionBonds: nc.constructionBonds, issues: nc.issues });
          delete c.redMonths;
          news.push({ kind: 'finance', railroad: id, text: `${tre.name} has had the ${rr.short} in the red for ${RED_MONTHS} months and goes to the bankers: ${money(need)} of bonds through ${best.bank.name} at ${(best.offer!.rate * 100).toFixed(1)}%.` });
        } else if (c.redMonths === RED_MONTHS + 1) {
          news.push({ kind: 'finance', railroad: id, text: `${tre.name} tries to sell bonds to clear the ${rr.short}'s floating debt, but no house will take them on its earnings.` });
        }
      } else if (state.month === 12 && c.issues?.length) {
        // With money to spare at the year's end he calls in the dearest bonds.
        const reserve = 300_000 + c.bondInterest;
        const i = c.issues.reduce((best, x, k) => (x.rate > c.issues![best]!.rate ? k : best), 0);
        const issue = c.issues[i]!;
        const amount = Math.floor(Math.min(issue.amount, (c.treasury - reserve) / 2.1) / 10_000) * 10_000;
        if (issue.rate >= 0.07 && amount >= 50_000) {
          retireBonds(c, i, amount);
          news.push({ kind: 'finance', railroad: id, text: `${tre.name} calls in ${money(amount)} of the ${rr.short}'s ${(issue.rate * 100).toFixed(1)}% bonds from the cash in hand, saving ${money(amount * issue.rate)} a year in interest.` });
        }
      }
    }

    // Counsel and the small claims.
    if (rr.segments.length && luck(state, id, 'claim') < CLAIM_CHANCE) {
      const worth = counselWorth(state, c);
      const who = CLAIMS[Math.floor(luck(state, id, 'claimant') * CLAIMS.length)]!;
      const asked = Math.round((3_000 + luck(state, id, 'claim-size') * 22_000) / 500) * 500;
      const law = executive(c, 'counsel');
      if (law && luck(state, id, 'claim-headed-off') < worth * 1.2) continue;
      const paid = Math.round((asked * (1 - worth * 0.8)) / 100) * 100;
      c.treasury -= paid;
      news.push({
        kind: 'event', railroad: id,
        text: law
          ? `${law.self ? 'You settle' : `${law.name} settles`} with ${who} on your ${rr.short} for ${money(paid)}; ${money(asked)} was asked.`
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
