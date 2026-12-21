import { mkdirSync, writeFileSync } from 'node:fs';
import { newRailGame } from '../../src/sim/rail/railGame';
import { stringifySave } from '../../src/sim/rail/saveGame';
mkdirSync('playtest', { recursive: true });
writeFileSync('playtest/spending-review.json', stringifySave(newRailGame('trunk-lines-1865', 271)));
