import { newRailGame } from '../../src/sim/rail/railGame';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('playtest', { recursive: true });
const game = newRailGame('trunk-lines-1865', 3);
const { clock, ...legacy } = game;
writeFileSync('playtest/legacy.json', JSON.stringify(legacy));
writeFileSync('playtest/damaged.json', '{broken');
