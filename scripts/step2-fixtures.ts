import {newRailGame,railStep} from '../src/sim/rail/railGame';
import {stringifySave} from '../src/sim/rail/saveGame';
import {writeFileSync} from 'node:fs';
const g=newRailGame('trunk-lines-1865',3);const g2=railStep(g,{type:'endTurn'});
writeFileSync('playtest/legacy.json',JSON.stringify(g));writeFileSync('playtest/next.json',stringifySave(g2));writeFileSync('playtest/damaged.json','{broken');
