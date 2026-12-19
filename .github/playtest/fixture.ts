import { nextDay } from '../../src/sim/rail/scheduler';
import { stringifySave } from '../../src/sim/rail/saveGame';
import { newRailGame } from '../../src/sim/rail/railGame';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('playtest', { recursive: true });
const game = newRailGame('trunk-lines-1865', 3);
const { clock, ...legacy } = game;
writeFileSync('playtest/legacy.json', JSON.stringify(legacy));
writeFileSync('playtest/damaged.json', '{broken');

let pilot = { ...newRailGame('trunk-lines-1865', 271), year: 1869, month: 9 };
while (pilot.clock.day < 23) pilot = nextDay(pilot);
writeFileSync('playtest/black-friday.json', stringifySave(pilot));
