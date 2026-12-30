import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { booksOf } from './bankBooks';
import { blockLabel, blockProblem, bondBlocks, bondBlocksMonth, listedRoadBonds, OFFER_MONTHS, rivalsTakeBlocks, roadBondHistory, roadBondName, type BondBlock } from './bondBlocks';
import { baronWorth } from './ending';
import { buildReport } from './report';
import { newRailGame, railNetWorth, railStep, type RailGameState, type RailNews } from './railGame';
import { baronBondsMonth, bondQuote, bondsAvailable } from './wrecking';

const SCENARIO = 'trunk-lines-1865';
const ROAD = 'columbus-indianapolis';

function fixed(x: number): Rng {
  const r = new Rng(1);
  r.next = () => x;
  return r;
}

function game(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 1));
  g.cash = 5_000_000;
  return g;
}

function withBlock(g: RailGameState, face = 300_000, price = 0.7): BondBlock {
  const b: BondBlock = { id: 1, railroad: ROAD, seller: 'Fisk & Hatch', face, price, months: 3, why: 'Test.' };
  g.bondBlocks = [b];
  g.bondBlockSeq = 1;
  return b;
}

describe('blocks of railroad bonds from the banking houses', () => {
  it('houses put blocks of bonded roads out to the market below the Street price', () => {
    const g = game();
    const news: RailNews[] = [];
    bondBlocksMonth(g, fixed(0), news);
    const blocks = bondBlocks(g);
    expect(blocks.length).toBeGreaterThan(0);
    expect(blocks.length).toBeLessThanOrEqual(4);
    for (const b of blocks) {
      expect(b.face).toBeGreaterThanOrEqual(50_000);
      expect(b.face).toBeLessThanOrEqual(bondsAvailable(g, b.railroad));
      expect(b.price).toBeLessThan(bondQuote(g, b.railroad));
    }
    expect(news.some((n) => n.kind === 'finance' && n.text.includes('offers'))).toBe(true);
  });

  it('nothing is offered when the dice say no', () => {
    const g = game();
    bondBlocksMonth(g, fixed(0.99), []);
    expect(bondBlocks(g)).toHaveLength(0);
  });

  it('you take a parcel at the asked price, with no commission, and the bonds join your holdings', () => {
    const g = game();
    withBlock(g);
    const s = railStep(g, { type: 'buyBondBlock', block: 1, face: 100_000 });
    expect(s.cash).toBe(g.cash - 70_000);
    expect(s.bondsHeld?.[ROAD]?.face).toBe(100_000);
    expect(s.bondsHeld?.[ROAD]?.cost).toBe(70_000);
    expect(s.bondBlocks?.[0]?.face).toBe(200_000);
    // Bought below the Street, so you are richer at once on paper.
    expect(railNetWorth(s)).toBeGreaterThan(railNetWorth(g));
    const all = railStep(s, { type: 'buyBondBlock', block: 1, face: 200_000 });
    expect(all.bondBlocks).toHaveLength(0);
    expect(all.bondsHeld?.[ROAD]?.face).toBe(300_000);
  });

  it('refuses odd parcels, more than is left, and more than your cash', () => {
    const g = game();
    withBlock(g);
    expect(blockProblem(g, 1, 15_000)).toMatch(/parcels/);
    expect(blockProblem(g, 1, 400_000)).toMatch(/left/);
    expect(blockProblem(g, 2, 10_000)).toMatch(/withdrawn/);
    g.cash = 1_000;
    expect(blockProblem(g, 1, 10_000)).toMatch(/cash/);
    expect(railStep(g, { type: 'buyBondBlock', block: 1, face: 10_000 })).toBe(g);
  });

  it('offers stay open three to six months', () => {
    expect(OFFER_MONTHS).toEqual([3, 6]);
    const g = game();
    bondBlocksMonth(g, fixed(0), []);
    for (const b of bondBlocks(g)) expect(b.months).toBe(3);
  });

  it('what is left when an offer runs out goes to the Exchange, with a line of its own', () => {
    const g = game();
    const b = withBlock(g);
    b.months = 1;
    const news: RailNews[] = [];
    bondBlocksMonth(g, fixed(0.99), news);
    expect(bondBlocks(g)).toHaveLength(0);
    expect(listedRoadBonds(g)).toEqual([ROAD]);
    expect(roadBondName(g, ROAD)).toMatch(/\d½?s$/);
    expect(news.some((n) => n.text.includes('quoted on the Exchange'))).toBe(true);
    // It is priced every month from then on, and you deal in it on the Street.
    bondBlocksMonth(g, fixed(0.99), []);
    expect(roadBondHistory(g, ROAD)).toHaveLength(2);
    const s = railStep(g, { type: 'tradeBonds', railroad: ROAD, face: 20_000, side: 'buy' });
    expect(s.bondsHeld?.[ROAD]?.face).toBe(20_000);
  });

  it('a block the barons buy up entire never reaches the Exchange', () => {
    const g = game();
    const b = withBlock(g);
    b.months = 1;
    b.face = 0;
    bondBlocksMonth(g, fixed(0.99), []);
    expect(listedRoadBonds(g)).toHaveLength(0);
  });

  it('a failed house dumps its paper at a deep discount', () => {
    const g = game();
    const c = g.companies[ROAD]!;
    // Jay Cooke has closed with a tenth of the road's bonds on its shelves.
    g.year = 1873;
    g.month = 9;
    g.bankBooks = structuredClone(booksOf(g));
    Object.assign(g.bankBooks.houses.cooke!, { paper: { [ROAD]: Math.round(c.bonds / 10) }, shut: { at: 1873 * 12 + 8, pays: 0.5 } });
    bondBlocksMonth(g, fixed(0.5), []);
    const b = bondBlocks(g).find((x) => x.railroad === ROAD);
    expect(b?.seller).toBe('Jay Cooke & Co.');
    expect(b!.price).toBeLessThan(bondQuote(g, ROAD) * 0.88);
    expect(blockLabel(b!)).toBe("Assignees' sale");
    // They sell it once.
    expect(g.bankBooks.houses.cooke!.paper[ROAD]).toBeUndefined();
  });

  it('railroad bonds you hold appear among the holdings in the report', () => {
    let g = game();
    withBlock(g);
    g = railStep(g, { type: 'buyBondBlock', block: 1, face: 100_000 });
    for (let i = 0; i < 3; i++) g = railStep(g, { type: 'endTurn' });
    const r = buildReport(g, 3);
    const p = r.positions.find((x) => x.kind === 'Railroad bonds');
    expect(p?.railroad).toBe(ROAD);
    expect(p!.value).toBeGreaterThan(0);
  });

  it("an ordinary block is a banker's offering", () => {
    expect(blockLabel({})).toBe("Banker's offering");
  });

  it('a rival baron with the cash takes a block that has been on offer a month', () => {
    const g = game();
    withBlock(g, 300_000, 0.7);
    for (const b of Object.keys(g.baronCash)) g.baronCash[b] = 10_000_000;
    const before = bondsAvailable(g, ROAD);
    const news: RailNews[] = [];
    rivalsTakeBlocks(g, fixed(0), news);
    // One baron takes a parcel, at least two-fifths of the block, at the house's price.
    expect(bondBlocks(g)[0]?.face).toBe(180_000);
    const [who, held] = Object.entries(g.baronBonds ?? {})[0]!;
    expect(held[ROAD]?.face).toBe(120_000);
    expect(g.baronCash[who]).toBe(10_000_000 - 84_000);
    // What a baron holds is no longer on the Street for you.
    expect(bondsAvailable(g, ROAD)).toBe(before - 120_000);
    expect(news.some((n) => n.text.includes('takes $120,000 of the'))).toBe(true);
    // The bonds count in his fortune and pay him their coupons.
    expect(baronWorth(g, who)).toBeGreaterThan(g.baronCash[who]!);
    const cash = g.baronCash[who]!;
    baronBondsMonth(g);
    expect(g.baronCash[who]).toBeGreaterThan(cash);
  });

  it('a baron short of cash, or a dice roll against, leaves the block for you', () => {
    const g = game();
    withBlock(g);
    for (const b of Object.keys(g.baronCash)) g.baronCash[b] = 10_000;
    rivalsTakeBlocks(g, fixed(0), []);
    expect(bondBlocks(g)[0]?.face).toBe(300_000);
    for (const b of Object.keys(g.baronCash)) g.baronCash[b] = 10_000_000;
    rivalsTakeBlocks(g, fixed(0.99), []);
    expect(bondBlocks(g)[0]?.face).toBe(300_000);
  });
});
