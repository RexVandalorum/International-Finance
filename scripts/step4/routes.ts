/** Paired, GC-controlled cold route planning profile. Keep each network and
 * finished route plan alive across the measurement; hashes exclude caches. */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import * as networkApi from '../../src/sim/rail/network';
import { getRailScenario } from '../../src/sim/rail/railGame';
import { planFlows } from '../../src/sim/rail/traffic';

const gc = (globalThis as typeof globalThis & { gc?: () => void }).gc;
if (!gc) throw new Error('Run under node --expose-gc');
const collect = () => { gc(); gc(); const m = process.memoryUsage(); return { heap: m.heapUsed, arrays: m.arrayBuffers }; };
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const results = [];
// Exactly one scenario per fresh process: no previous network can be collected during the next measurement.
const scenarios = [process.argv[3] ?? 'trunk-lines-1865'];
for (const id of scenarios) {
  const scenario = getRailScenario(id);
  const before = collect();
  const t = performance.now();
  const network = networkApi.buildNetwork(scenario);
  const plan = planFlows(network);
  const elapsed = performance.now() - t;
  const after = collect();
  // Access the live objects after collection to ensure neither could be discarded.
  const routeHash = hash({ flows: plan.flows, book: [...plan.book] });
  const stats = (networkApi as typeof networkApi & { routeTreeCacheStats?: (n: networkApi.Network) => { trees: number; states: number } }).routeTreeCacheStats;
  const ambientAfterPlanning = stats?.(network) ?? null;
  const connected = [...network.edges].filter(([, e]) => e.length).map(([city]) => city);
  const requests = connected.slice(0, 48).flatMap((from, i) => [connected[(i + 1) % connected.length]!, connected[(i + 4) % connected.length]!].map(to => [from, to] as const));
  const query = performance.now();
  const queried = requests.map(([from, to]) => networkApi.findRoute(network, from, to));
  const queryMs = performance.now() - query;
  const queryHash = hash(queried);
  // Repeat a recent eight-origin working set: the bounded cache still hits.
  const warmRequests = requests.slice(-16);
  const warmStart = performance.now();
  for (let i=0; i<20; i++) for (const [from,to] of warmRequests) networkApi.findRoute(network,from,to);
  const warmQueryMs = performance.now()-warmStart;
  const ambientAfterQueries = stats?.(network) ?? null;
  const row = { scenario: id, cities: scenario.cities.length, roads: scenario.railroads.length, flows: plan.flows.length, pairs: plan.book.size,
    elapsedMs: +elapsed.toFixed(3), retainedHeapBytes: after.heap - before.heap, retainedArrayBytes: after.arrays - before.arrays,
    routeHash, queryHash, queryMs: +queryMs.toFixed(3), warmQueryMs: +warmQueryMs.toFixed(3), queries: requests.length, ambientAfterPlanning, ambientAfterQueries };
  results.push(row);
  console.log(JSON.stringify(row));
}
writeFileSync(process.argv[2] ?? 'routes.json', JSON.stringify({ node: process.version, results }, null, 2));
