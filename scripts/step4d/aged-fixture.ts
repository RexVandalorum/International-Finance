/** Produce real late-game browser fixtures from a fully verified soak save. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { parseSave, stringifySave } from '../../src/sim/rail/saveGame';
import { closesMonth, nextDay } from '../../src/sim/rail/scheduler';
const [source,dir]=process.argv.slice(2);
assert.ok(source&&dir);
let g=parseSave(readFileSync(source,'utf8'));
assert.equal(g.scenarioId,'trunk-lines-1865');
assert.equal(g.year,1870);
assert.equal(g.month,1);
assert.equal(g.clock.day,1);
assert.ok(g.events.includes('black-friday'));
while(!closesMonth(g)&&!g.finished)g=nextDay(g);
assert.ok(!g.finished&&closesMonth(g));
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'/aged-start.json',stringifySave(g));
writeFileSync(dir+'/aged-closed.json',stringifySave(nextDay(g)));
