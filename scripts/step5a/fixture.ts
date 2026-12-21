import { mkdirSync, writeFileSync } from 'node:fs';
import { newRailGame } from '../../src/sim/rail/railGame';
import { stringifySave } from '../../src/sim/rail/saveGame';
mkdirSync('playtest',{recursive:true});
writeFileSync('playtest/desk-start.json',stringifySave(newRailGame('trunk-lines-1865',271,{baron:'vanderbilt'})));
writeFileSync('playtest/desk-empty.json',stringifySave(newRailGame('trunk-lines-1865',271,{sandbox:{roads:0,roadIds:[],history:'random',endYear:null,cash:5_000_000}})));
