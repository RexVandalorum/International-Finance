// Writes timings.json, the seconds each test file takes, so shard.mjs can
// balance the GitHub test jobs. Refresh it when the jobs come out uneven,
// from a vitest JSON report or from the logs of the GitHub test jobs (the
// lines vitest prints for each file, such as "✓ src/x.test.ts (4 tests) 812ms"):
//
//   npx vitest run --reporter=json --outputFile=/tmp/vitest.json
//   node scripts/tests/timings.mjs /tmp/vitest.json
//   node scripts/tests/timings.mjs share-1.log share-2.log ...
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
/** Seconds a file spends loading the game before its first test, which the log lines leave out. */
const LOADING = 3;
const out = {};
for (const path of process.argv.slice(2)) {
  const text = readFileSync(path, 'utf8');
  if (text.trimStart().startsWith('{')) {
    for (const r of JSON.parse(text).testResults) {
      // The file's own span, setup and imports included.
      out[relative(root, r.name).split(sep).join('/')] = Math.max(0.1, Math.round((r.endTime - r.startTime) / 100) / 10);
    }
    continue;
  }
  // eslint-disable-next-line no-control-regex
  for (const m of text.replace(/\x1b\[[0-9;]*m/g, '').matchAll(/[✓❯×] (src\/\S+\.test\.ts) \([^)]*\)\s+(\d+)ms/g)) {
    out[m[1]] = Math.round(Number(m[2]) / 100) / 10 + LOADING;
  }
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(root, 'scripts', 'tests', 'timings.json'), JSON.stringify(sorted, null, 1) + '\n');
console.log(`${Object.keys(out).length} files, ${Math.round(Object.values(out).reduce((a, b) => a + b, 0) / 60)} minutes in all`);
