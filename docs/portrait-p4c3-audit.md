# P4C3 — visual portrait metadata audit

All 361 existing painted sitters reviewed against the exact portrait asset set embedded in the successful P4C2 offline build. Review limited to visible grooming. Art bytes, IDs, order, gender, age, fictional ancestry designation, saved designs and game mechanics remain unchanged. Borderline colour and grooming categories were retained; no ancestry inferred from visuals and no artificial hair colour assigned to shaved or covered heads.

## Corrections (5 portraits)

| Sitter | Before (changed trait) | After | Reason |
|---|---|---|---|
| 02 | Sideburns | Muttonchops | Broad side whiskers connected to mustache |
| 17 | Side-parted | Short curls | Short curls, no distinct part |
| 24 | Side-parted | Short curls | Short curls, no distinct part |
| 38 | Black | Grey | Predominantly gray curls |
| 53 | Braided crown | Unspecified (no matching option) | Long hanging braid, not a braided crown |

The previous P4C2 QA note about 61 and 63 is withdrawn: visual review of the current file set confirms 61 has dark side-parted hair and a clean-shaven face; 63 has dark brown side-parted hair and a trimmed mustache. Neither is bald. The audit therefore preserves both tags. Portrait 53 shows a hanging braid; no current filter describes it, so the hairstyle is unspecified and the face remains selectable without a hairstyle filter.

## Measured filter coverage

| Number of appearance filters alongside demographic cohort | Nonempty combinations before → after | Single-result combinations before → after | Two-to-five before → after | Six-plus before → after |
|---|---|---|---|---|
| 1 | 333 → 335 | 99 → 101 | 187 → 187 | 47 → 47 |
| 2 | 551 → 557 | 285 → 295 | 253 → 249 | 13 → 13 |
| 3 | 236 → 239 | 150 → 155 | 86 → 84 | 0 → 0 |

The eight-choice baseline in every one of 36 demographic cohorts is unchanged. Exact intersections are not guaranteed six to eight matches; truthful visual matching takes priority over higher counts. Historical P4C/P4C2 metrics use the frozen pre-audit tags; the current filter report measures corrected tags. Revision-one filtered seeded generation retains its original 60-ID metadata/pool; future NPC selection remains based on unchanged demographic pools. No new portraits added.
