import { mkdirSync, writeFileSync } from 'node:fs';
import { newRailGame, type RailNews } from '../../src/sim/rail/railGame';
import { stringifySave } from '../../src/sim/rail/saveGame';
const g = newRailGame('trunk-lines-1865', 271);
const d = { year: g.year, month: g.month, day: 2 };
const cases: [NonNullable<RailNews['pop']>, RailNews['kind']][] = [["won","event"],["lost","event"],["election","politics"],["defected","politics"],["margin","market"],["cornered","event"],["panic","market"],["richest","personal"],["charter","politics"],["charterLost","politics"],["consolidated","politics"],["unconsolidated","politics"],["opened","building"],["strike","event"],["fortune","personal"],["birth","personal"],["wedding","personal"]];
for (const [pop,kind] of cases) g.news.push({ kind, pop, text: `G2 artwork review — ${pop}. This notice is a synthetic visual test, not a simulated result.`, day:d.day });
mkdirSync('playtest', { recursive: true });
writeFileSync('playtest/The Iron Barons - G2 Artwork Review.json', stringifySave(g));
