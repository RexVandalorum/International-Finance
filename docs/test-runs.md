# Test runs

The full suite is about 250 files and 70 minutes of test time. Run in one
job on GitHub it took about 22 minutes.

## On GitHub

`.github/workflows/ci.yml` runs the type check and build in one job and the
tests in five jobs side by side. `scripts/tests/shard.mjs` deals the files into
five shares of about equal time, by the seconds in `scripts/tests/timings.json`.
A new test file counts as a middling one until the timings are refreshed. The
`check` job passes only when the build and every share pass.

Refresh the timings when the shares come out uneven, from the logs of the five
test jobs or from a local JSON report:

    node scripts/tests/timings.mjs share-1.log share-2.log share-3.log share-4.log share-5.log
    npx vitest run --reporter=json --outputFile=/tmp/vitest.json && node scripts/tests/timings.mjs /tmp/vitest.json

## Locally

    npm test                 everything
    npm run test:quick       the files that usually take under 10 seconds (about 100 files, a few minutes)
    npm run test:share 2/5   one share, as GitHub runs it
    node scripts/tests/shard.mjs list 2/5   the files in a share, with their seconds
