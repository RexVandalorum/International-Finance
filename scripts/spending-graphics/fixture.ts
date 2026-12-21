import { mkdirSync, writeFileSync } from 'node:fs';
import { newRailGame } from '../../src/sim/rail/railGame';
import { stringifySave } from '../../src/sim/rail/saveGame';
mkdirSync('playtest', { recursive: true });
// Synthetic artwork review only: 1870 makes the Alaska trip selectable.
const game = newRailGame('trunk-lines-1865', 271);
game.year = 1870;
writeFileSync('playtest/spending-review.json', stringifySave(game));
