import { mkdirSync, writeFileSync } from 'node:fs';
import { newRailGame } from '../../src/sim/rail/railGame';
import { closesMonth, nextDay } from '../../src/sim/rail/scheduler';
import { stringifySave } from '../../src/sim/rail/saveGame';
mkdirSync('playtest',{recursive:true});
writeFileSync('playtest/desk-start.json',stringifySave(newRailGame('trunk-lines-1865',271,{baron:'vanderbilt'})));
writeFileSync('playtest/desk-empty.json',stringifySave(newRailGame('trunk-lines-1865',271,{sandbox:{roads:0,roadIds:[],history:'random',endYear:null,cash:5_000_000}})));

// Real quarter and year closings, including the actual committed monthly books.
// A cash-only sandbox avoids unrelated board, works and receivership decisions
// in this isolated test of the report delivery gate. Other cases test controlled roads.
let state = newRailGame('trunk-lines-1865',271,{sandbox:{roads:0,roadIds:[],history:'random',endYear:null,cash:5_000_000}});
for (let i=0;i<370;i++) {
  if (closesMonth(state) && state.month===3) writeFileSync('playtest/desk-quarter-end.json',stringifySave(state));
  if (closesMonth(state) && state.month===12) {
    writeFileSync('playtest/desk-year-end.json',stringifySave(state));
    break;
  }
  state=nextDay(state);
}
