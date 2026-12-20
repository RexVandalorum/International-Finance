import { nextDay } from '../../src/sim/rail/scheduler';
import { stringifySave } from '../../src/sim/rail/saveGame';
import { DEFAULT_SPEC } from '../../src/sim/rail/building';
import { newRailGame, railStep } from '../../src/sim/rail/railGame';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('playtest', { recursive: true });
const game = newRailGame('trunk-lines-1865', 3);
const { clock, ...legacy } = game;
writeFileSync('playtest/legacy.json', JSON.stringify(legacy));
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
