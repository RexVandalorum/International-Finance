# P4 portrait production plan (P3C baseline)

The 60 current fictional faces use provisional visual tags. Audit the tags against each finished illustration before expanding them. Do not generate any final artwork as part of P3C.

## Baseline coverage

There are 36 gender × age × ancestry cohorts. Target eight per cohort (288 usable portraits); the current catalog needs 229 additional correctly tagged faces to meet this baseline. 11 cohorts currently have no matching face. Hair and facial-hair combinations are secondary coverage, not a promise of eight matches for every mathematically possible combination.

| Ancestry | Male young | Male middle | Male elderly | Female young | Female middle | Female elderly |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| European | 4 | 8 | 6 | 3 | 3 | 4 |
| African | 2 | 3 | 1 | 1 | 1 | 2 |
| Middle Eastern | 0 | 3 | 0 | 0 | 2 | 0 |
| South Asian | 1 | 1 | 3 | 1 | 1 | 1 |
| East Asian | 2 | 1 | 1 | 2 | 2 | 0 |
| Indigenous American | 0 | 0 | 0 | 0 | 0 | 0 |

## Production and quality gate

1. Fill empty cohorts first, then the remaining eight-per-cohort gaps. Prioritize diverse facial structures, historically appropriate hair, and age-appropriate hair colors; avoid stereotypes and misleading tags.
2. Use the five approved demographic illustrations as style anchors: flat hand-painted 2D, muted palette, period costume, comparable pose, transparent backdrop with clean silhouette, no 3D/pixel effects. Preserve existing composition/finish compatibility.
3. Use remaining capacity in a 300–400 total-face target for commonly selected hair/facial hair combinations; select distribution from the coverage report, not a Cartesian product.
4. Add unique append-only sitter IDs and verified tags. Do not alter the first 60 ID ordering or the v1 generator, which existing agent and legacy-officer identities depend on. Introduce a new generator revision for newly created characters only with explicit persistence/migration. Saved designs must retain their exact ID.
5. Historical barons: separately commissioned, historically researched individual likenesses under `src/assets/portraits/historical-painted/<baron-id>.webp`. Keep current photos until approved; do not use fictional portraits as historical likenesses.
6. Run the catalog report, browser checks at desktop and mobile, offline HTML build, and save/reload tests. Measure compressed asset size, decode latency, startup and page transitions with the real expanded art; P3C only verifies the existing 60-face baseline.

Run `npx vite-node scripts/portrait-studio/coverage.ts` for the live count and deficits. Empty or very narrow filters remain explicit rather than substituting a nonmatching face. Existing agents and saved employees keep their identity even if a face has already been reused; new staff recruitment avoids occupied faces when suitable alternatives exist.

## P4A — first production batch

30 new approved-for-review fictional busts (IDs 61–90): all 11 previously empty cohorts now have options. The batch supplies three young, three middle-aged and three elderly Indigenous American men; two women per Indigenous American age band; three young and three elderly Middle Eastern men; two young and two elderly Middle Eastern women; two elderly East Asian women; one young and two middle-aged European men. The catalog now has 90 portraits, all 36 demographic cohorts represented, and a remaining 201-face deficit toward eight per cohort. This is not yet a guarantee of six to eight choices for every secondary hair-filter intersection.

Assets retain 300×388 alpha WebP format and existing renderer placement. Art is generated as fictional character concepts and reviewed for visual diversity, historical dress, apparent age, hair style and compositing. Rejected near-duplicates were not included. Original 60 IDs and metadata remain unchanged. The current origin-aware pickCatalogFace can draw new applicants from the full catalog; existing staff and agent rosters retain stored/frozen portrait IDs. Update the next batch with the live coverage JSON, not the original baseline above. The web build uses separate art files; use build:single for the offline build (see docs/game-pictures.md).

## P4B1 — progressive expansion

40 new fictional portraits selected from 48 candidates (IDs 91–130), with eight rejected for insufficient visual distinction or fit. Adds 12 African, 12 South Asian, 8 East Asian, 4 European, 3 Middle Eastern and 1 Indigenous American faces. There are now 130 catalog portraits (74 men, 56 women), all 36 base demographic cohorts represented, and 161 faces still needed toward eight per cohort. Existing 90 faces and their ordering are unchanged. Catalog tags reflect the fictional concepts and the reviewed artwork, not inferred real ancestry. The same 300×388 alpha WebP layering format is used; new NPCs can draw from the expanded pool while stored and frozen legacy IDs remain stable. More diversity of pose, costume details and hair combinations should be emphasized in future batches. This is a progressive target, not a promise of eight results for every hair-filter combination.

## P4B2 — broaden demographics, poses and clothing

45 new fictional portraits selected from 48 candidates (IDs 131–175). Adds 8 African, 7 South Asian, 9 East Asian, 3 European, 8 Middle Eastern and 10 Indigenous American faces. The catalog now contains 175 portraits (89 men, 86 women); at least 4 per base demographic cohort, and 116 faces still needed for eight per age/gender/ancestry combination. Includes eye-level, frontal and left-facing poses with varied collars, tailoring and expressions. Three near-duplicates were rejected. Retains existing 130 IDs, all save formats, previous legacy selection cutoffs, current game mechanics, 300×388 alpha WebP format, backgrounds and cosmetic finish controls. New NPCs can select the expanded catalog; saved identities remain unchanged. Hair-filter intersections continue to require additional top-ups, and historical baron artwork remains separate.

## P4B3 — strengthen underrepresented combinations and grooming variety

42 new fictional portraits selected from 48 candidates (IDs 176–217); six near-duplicates excluded. Adds 4 African, 8 South Asian, 9 East Asian, 4 European, 8 Middle Eastern and 9 Indigenous American faces. Catalog now contains 217 portraits (110 men, 107 women); all 36 base demographic cohorts have at least 5 choices, with 74 faces still needed for eight per cohort. Greater variety in facial hair, hairline, expression, and poses; actual visible grooming assigned to filters. Existing 175 IDs, all save formats, legacy selection cutoffs, gameplay mechanics, 300×388 alpha WebP format, backgrounds and finish controls unchanged. Future rounds should complete the eight-per-cohort baseline and target secondary filter coverage. Historical baron artwork remains separate.

## P4B4 — reach six or more portraits per demographic cohort

45 new fictional portraits selected from 48 candidates (IDs 218–262); three near-duplicates excluded. Adds 10 African, 7 South Asian, 6 East Asian, 5 European, 10 Middle Eastern and 7 Indigenous American faces. The catalog now contains 262 portraits (134 men, 128 women); all 36 base demographic cohorts have at least six choices, with 29 additional faces needed for eight per cohort. Distinct grooming, clothing, glasses, expressions and poses preserve the approved 19th-century painted direction. Existing 217 IDs, all save formats, legacy selection cutoffs, gameplay mechanics, 300×388 alpha WebP format, backgrounds and finish controls unchanged. New NPCs can use appended portraits. The next round should complete the eight-per-cohort baseline before targeting secondary-filter intersections. Historical baron artwork remains separate.

## P4B5 — complete eight-per-cohort demographic baseline

29 new fictional portraits selected from 36 candidates (IDs 263–291); seven unused alternate candidates held out to avoid unnecessary overfill. Adds 3 European, 4 African, 4 Middle Eastern, 6 South Asian, 6 East Asian and 6 Indigenous American faces. Total 291 (146 men, 145 women); all 36 base demographic cohorts have at least eight choices (35 exactly eight, middle-aged European men ten). Baseline deficit is zero. One original portrait is not tagged with an ancestry. New grooming options include long beards, bald/shaved head, muttonchops, sideburns, and period hair arrangements. Existing 262 IDs, save format and frozen legacy pools unchanged. No changes to generation logic, UI controls, game mechanics or historical baron portraits. Subsequent work should audit secondary filter intersections and prioritize plausible underrepresented hairstyles/colours/facial hair; the baseline does not imply eight portraits for every restrictive multi-filter combination.

## P4C — first advanced appearance-filter production batch

35 new fictional portraits selected from 36 candidates (IDs 292–326); one near-duplicate excluded. Catalog now contains 326 (170 men, 156 women) and all 36 demographic cohorts retain at least eight. Adds 9 European, 4 African, 5 Middle Eastern, 6 South Asian, 6 East Asian and 5 Indigenous American faces. Targeted counts before → after: bald/shaved 4→16, brown hair 5→11, sideburns 5→8, handlebar mustache 7→13, blond 8→10, muttonchops 8→10, long beard 8→10 and auburn 11→12. Missing scalp hair remains untagged, not assigned a colour from facial hair. Existing 291 IDs, metadata, save formats, frozen pools, gameplay and UI layout unchanged.

The coverage artifact now reports distinct *nonempty* intersections of one, two or three appearance filters plus the base demographic group, comparing to the frozen first 291 portraits: one 300→333, two 494→551, three 214→236. This is observed availability, not a guarantee of six to eight faces at every intersection. Three-filter matches remain especially sparse (185 of 236 have one face; none have six or more). The report also lists per-cohort availability for all individual appearance values. Future batches can use these measurements for targeted, historically plausible combinations rather than treating arbitrary or implausible Cartesian products as required. Historical baron portraits remain separate.

## P4C2 — give existing exact filter combinations another choice

35 distinct new fictional portraits (327–361) selected from 36 candidates, one rejected for visual similarity. Adds 6 European, 6 African, 6 Middle Eastern, 6 South Asian, 6 East Asian and 5 Indigenous American faces for a total of 361 (187 men, 174 women). All 36 demographic cohorts retain at least eight. Each new portrait is tagged to match a previously single-result exact metadata combination; selection was balanced across demographic cohorts and historically plausible traits, not based on nonexistent player-usage telemetry. The elderly Indigenous American male candidate was excluded for insufficient visual distinction. Exact singleton count 185→150; multiple-result exact combinations 51→86. Two-filter singletons fall 340→285 and one-filter singletons 109→99. No new exact combinations are claimed: the priority is depth, not breadth. The coverage report adds the 326-portrait comparison and lists strengthened singleton IDs for auditing. Prior IDs, metadata, save formats, frozen pools, mechanics and UI layout remain unchanged.

Legacy QA note: during side-by-side comparison, existing sitters 61 and 63 appear closely shaved while their older scalp-hair tags specify black/dark brown side-parted hair; 63 also appears clean-shaven despite its mustache tag. Their existing artwork bytes were checked against the repository. The new alternatives accurately match the intended tags, but the two original metadata entries remain unchanged pending a separate, systematic legacy tag audit. The measured coverage is metadata-based, not a visual guarantee that both older and newer faces match precisely. Further work should prioritize this audit and the remaining sparse intersections; historical baron portraits remain separate.


## P4C3 — legacy appearance metadata audit

Reviewed all 361 sitter images; corrected 5 clear grooming-tag discrepancies, retaining artwork, demographic tags, IDs, ordering, save format, gameplay and legacy generation. See [visual audit](portrait-p4c3-audit.md) for the corrections, amended 61/63 finding and before/after coverage. All 36 cohorts still have at least eight options. Future production should use the corrected coverage metrics; historical baron art remains separate.
