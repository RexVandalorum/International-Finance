import { closesMonth, command, nextDay } from '../../src/sim/rail/scheduler';
import { parseSave, stringifySave } from '../../src/sim/rail/saveGame';
import { DEFAULT_SPEC } from '../../src/sim/rail/building';
import { newRailGame, railStep, RAIL_SCENARIOS } from '../../src/sim/rail/railGame';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
mkdirSync('playtest', { recursive: true });
const game = newRailGame('trunk-lines-1865', 3);
const { clock, ...legacy } = game;
writeFileSync('playtest/legacy.json', JSON.stringify(legacy));
writeFileSync('playtest/fresh.json', stringifySave(game));
writeFileSync('playtest/damaged.json', '{broken');

let pilot = { ...newRailGame('trunk-lines-1865', 271), year: 1869, month: 9 };
while (pilot.clock.day < 23) pilot = nextDay(pilot);
writeFileSync('playtest/black-friday.json', stringifySave(pilot));
// An imported legacy letter has a recorded arrival on the same day as the
// real, scheduler-committed Black Friday picture and market bulletin.
pilot.news.push({ kind: 'market', from: 'broker', text: 'Broker test letter arrives on the 24th.', day: 24 });
writeFileSync('playtest/overlap.json', stringifySave(pilot));

const build = railStep(newRailGame('trunk-lines-1865', 271), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, publicShares: 8_000 });
const road = build.founded[0]!.id;
build.companies[road]!.treasury = 5_000_000;
build.projects.push({ id: 'daily-browser-work', railroad: road, owner: build.companies[road]!.controller, from: 'toledo', to: 'detroit', miles: 55, cost: 31_000, spent: 29_000, months: 1, stage: 'building', monthsLeft: 0, spec: { ...DEFAULT_SPEC }, workReview: build.year * 12 + build.month });
writeFileSync('playtest/construction.json', stringifySave(build));

let strategy = newRailGame('trunk-lines-1865', 271);
strategy.raids.vanderbilt = { target: 'ny-central', months: 2, reported: 0 };
strategy.holdings.erie = Math.ceil(strategy.companies.erie!.shares * 0.3);
while (strategy.clock.day < 7) strategy = nextDay(strategy);
writeFileSync('playtest/strategy.json', stringifySave(strategy));

let closing = newRailGame('trunk-lines-1865', 271);
closing = railStep(closing, { type: 'buy', railroad: 'hudson-river', shares: 10 });
while (closing.clock.day < 31) closing = nextDay(closing);
writeFileSync('playtest/month-close.json', stringifySave(closing));

// The browser uses real committed states and closes them through the actual
// Clock and worker, not a hidden date-skip or synthetic month-end action.
const manifest: { label: string; start: string; expected: string; roads: number; month: number; year: number; worthCount: number }[] = [];
const cases: { label: string; state: ReturnType<typeof newRailGame> }[] = RAIL_SCENARIOS.map(s => ({ label: s.id, state: newRailGame(s.id, 271) }));
let zero = newRailGame('trunk-lines-1865', 271, { sandbox: { roads: 0, roadIds: [], history: 'random', endYear: null, cash: 5_000_000 } });
zero = railStep(zero, { type: 'found', name: 'Browser Founding Railway', capital: 800000, publicShares: 8000 });
// The road is chartered in January and its normal annual meeting would hold
// the clock. Configure the existing optional attendance preference to isolate
// settlement without silently bypassing an actual required board decision.
zero = command(zero, { type: 'meetingCall', railroad: zero.founded[0]!.id, call: false });
cases.push({ label: 'founding-sandbox', state: zero });
for (const { label, state } of cases) {
  let last = state;
  while (!closesMonth(last)) last = nextDay(last);
  const expected = nextDay(last);
  const input = label + '-last.json', expectedFile = label + '-closed.json';
  writeFileSync('playtest/' + input, stringifySave(last));
  writeFileSync('playtest/' + expectedFile, stringifySave(expected));
  manifest.push({ label, start: input, expected: expectedFile, roads: Object.keys(state.companies).length, year: expected.year, month: expected.month, worthCount: expected.worthHistory.length });
}
writeFileSync('playtest/manifest.json', JSON.stringify(manifest));
// This fixture measures a full ordinary month of 4× play and a cached second
// close in the large pilot, where every daily operating interval is real.
writeFileSync('playtest/perf-start.json', stringifySave(newRailGame('trunk-lines-1865', 271)));
// Deterministic queued purchase expected from actual UI clicks on the old
// snapshot while the production background close is held.
const last = parseSave(readFileSync('playtest/trunk-lines-1865-last.json', 'utf8'));
const after = nextDay(last);
writeFileSync('playtest/replacement.json', stringifySave(nextDay(newRailGame('trunk-lines-1865', 3))));
for (const lot of [1, 10, 100, 1000, 10000]) {
  let g = after;
  for (let i = 0; i < 3; i++) g = command(g, { type: 'buy', railroad: 'hudson-river', shares: lot });
  writeFileSync('playtest/queued-' + lot + '.json', stringifySave(g));
}
