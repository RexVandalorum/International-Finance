// Runs one share of the test files, or the quick ones only, so the GitHub
// checks can run the whole suite as several jobs side by side.
//
//   node scripts/tests/shard.mjs 2/4     the second of four shares
//   node scripts/tests/shard.mjs quick   every file that usually takes under QUICK seconds
//   node scripts/tests/shard.mjs list 2/4  print the files of a share without running them
//
// Shares are balanced by how long each file took when timings.json was last
// written (node scripts/tests/timings.mjs <vitest json report>). A file not in
// it yet counts as a middling one. Any extra arguments go on to vitest.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
/** Files that usually finish in less than this many seconds make up the quick run. */
const QUICK = 10;

/** Every test file vitest would run (vite.config.ts: src/**\/*.test.ts), as forward-slash paths from the root. */
export function testFiles(dir = join(root, 'src')) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return testFiles(path);
    return name.endsWith('.test.ts') ? [relative(root, path).split(sep).join('/')] : [];
  }).sort();
}

export function timings() {
  try {
    return JSON.parse(readFileSync(join(root, 'scripts', 'tests', 'timings.json'), 'utf8'));
  } catch {
    return {};
  }
}

/** Deal the files into n shares, longest first, each to the share with least time so far. */
export function shares(files, times, n) {
  const known = files.map((f) => times[f]).filter((t) => t !== undefined).sort((a, b) => a - b);
  const middling = known.length ? known[Math.floor(known.length / 2)] : 1;
  const cost = (f) => times[f] ?? middling;
  const out = Array.from({ length: n }, () => ({ files: [], seconds: 0 }));
  for (const f of [...files].sort((a, b) => cost(b) - cost(a) || a.localeCompare(b))) {
    const least = out.reduce((best, s) => (s.seconds < best.seconds ? s : best));
    least.files.push(f);
    least.seconds += cost(f);
  }
  return out;
}

function pick(arg, files, times) {
  if (arg === 'quick') return files.filter((f) => (times[f] ?? 0) < QUICK);
  const m = /^(\d+)\/(\d+)$/.exec(arg ?? '');
  if (!m || +m[1] < 1 || +m[1] > +m[2]) throw new Error(`Give a share such as 1/4, or quick (got ${arg}).`);
  return shares(files, times, +m[2])[+m[1] - 1].files.sort();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [first, ...rest] = process.argv.slice(2);
  const listOnly = first === 'list';
  const [arg, ...extra] = listOnly ? rest : [first, ...rest];
  const times = timings();
  const files = pick(arg, testFiles(), times);
  const seconds = files.reduce((s, f) => s + (times[f] ?? 0), 0);
  console.log(`${files.length} test files, about ${Math.round(seconds / 60)} minutes of test time (${arg})`);
  if (listOnly) {
    for (const f of files) console.log(`  ${f}  ${times[f] ?? '?'}s`);
    process.exit(0);
  }
  if (!files.length) process.exit(0);
  const run = spawnSync('npx', ['vitest', 'run', ...extra, ...files], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  process.exit(run.status ?? 1);
}
