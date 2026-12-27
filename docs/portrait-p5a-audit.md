# P5A — Historical baron portrait audit and production plan

**Audit baseline:** main commit `cba883abf6f2eb99ae5984458fe7e064ebcdbf31` (P4C2, 361 custom portraits). P4C3 PR #351 was still open when this audit began; its five custom grooming metadata corrections are independent of this document. This change is documentation only; no artwork, simulation, UI code, saved data, or main changes.

## Executive summary

The historical portrait slot already exists at `src/assets/portraits/historical-painted/<baron-id>.webp`, but contains only a README. **Zero** dedicated painted historical portraits have been installed. A complete first production pass calls for **124 distinct named people** in the ten authored campaign rosters, of whom **37 can be selected at the start of at least one campaign**. The five additional world-map sandbox scenarios contain empty authored baron arrays and create fictional rivals separately. Four company entities in the authored rosters are not people and must not receive a human likeness.

The historical roster comprises 163 scenario entries (159 people-occurrences plus four entities), with 51 playable occurrences. Deduplication is by historical identity, not blindly by ID: the same game ID `forbes` represents two different historical people. All counts were extracted from the source rosters including Gateway's inherited Railroad Fever entries. Playability uses the real function `playableBarons`: no arrival, no heirOf, entry in BARON_TRAITS. These counts are not a promise every person has a biography or a current portrait surface.

| Current art route for distinct historical people | Count | Action |
|---|---:|---|
| Existing individual grayscale JPEG | 12 | Commission new painted likeness; retain original as fallback/reference |
| Existing parameterized drawn SVG | 47 | Research a historical image and replace legacy face |
| No dedicated portrait design | 47 | Research from scratch; currently default SVG if invoked, initials/no biography in some surfaces |
| Generic stock painted face, Japanese scenario | 17 | Replace with researched individual likeness (only four fictional sitter IDs are currently reused) |
| Colliding ID displaying American Forbes rather than British Forbes if rendered | 1 | Separate presentation identity before introducing new artwork |
| **Total** | **124** | All listed in inventory |

All 28 root portrait JPEGs were fetched at the baseline, their Git blob hashes verified, and visually inspected. Each is 300×360 pixels. They include uneven grayscale/sepia tonal ranges, some later-life photographs and engravings, inconsistent head scale and one visible white caption strip (Sproule). There are 12 photographs/engravings for roster people, 16 gallery/biographical figures outside the authored rosters. Retain all 28 for legacy photo gallery, uploaded/saved portraits and original fallback behavior; do not overwrite them. The repo comments describe them as sourced from public-domain originals, but no per-file original source/date/rights record was found in the portrait directory. Treat the file names and gallery identity mapping as evidence of intended subject, not proof of attribution or date.

- [Complete portrait replacement inventory](portrait-p5a-inventory.csv): 124 named people, game IDs, proposed art keys, start/arrival/succession years and approximate ages, playable priority, current rendering route, biography ID match and targeted reference search.
- [Existing photo asset manifest](portrait-p5a-photo-assets.csv): all 28 photo files, exact Git blob hashes, dimensions, scope and disposition.
- The inventory contains 20 individually located public archival/catalogue reference leads (including all 11 pilot figures); the remainder have targeted search instructions, **not** verified references. Even identified catalogue records require actual image, subject, date and rights review before production.

## Scenario coverage

| Source scenario | Authored entries (incl. entities) | Playable at start | |
|---|---:|---:|---|
| gateway-1847 | 15 | 6 |  |
| germany-1844 | 14 | 4 |  |
| indiana-1840 | 15 | 5 |  |
| japan-1881 | 19 | 5 | Two company entities excluded from person inventory |
| ny-central-1853 | 8 | 6 |  |
| pacific-race-1864 | 16 | 3 |  |
| railway-interest-1848 | 39 | 6 |  |
| railway-mania-1844 | 8 | 7 |  |
| south-1865 | 18 | 2 | Two company entities excluded from person inventory |
| trunk-lines-1865 | 11 | 7 |  |
| Total occurrences | 163 | 51 | 124 unique people |

Excluded company entities: `security-co`, `richmond-terminal`, `toho`, `hozensha`. Fictional `rival-N` sandbox barons, agents, officers, plungers and 361 custom faces are distinct systems; defer them. 16 root gallery photos concern additional figures, not named authored scenario barons; keep them available unchanged (including the biographies where already used), but do not silently expand this initiative to them. The current history page assembles lives from BIOGRAPHIES/FIGURES; 72 inventory rows have a matching ID (one is the Forbes collision), and 52 do not. Missing biographical text is a separate content issue, not permission to change mechanics or invent biographies.

## Integration audit and presentation requirements

| File / path | Observed behavior | P5C action |
|---|---|---|
| `src/ui/paint/BaronPortrait.tsx` | Eager WebP glob; illustration passed directly to Likeness. Fallback: biography photo, root JPEG, sandbox stranger, or BASE portrait. | Load exact historical identity art and optional age/era variant; retain fallback when missing. |
| `src/ui/paint/Likeness.tsx` | Illustration takes precedence over photograph and painted-design layers; mounted card, 1.2 height ratio. | Preserve priority and unfiltered colour; add dedicated identifier for reliable testing if needed. |
| `src/ui/rail/NewGame.tsx` | 32px unmounted picker and 110px mounted BaronSheet (CSS shrinks it). | Pass active scenario context; verify crop/legibility in both and at mobile breakpoint. |
| `src/ui/rail/History.tsx` | 110px biography image only if old photo or BARON_PORTRAITS entry exists; otherwise initials. Shared opening and in-game History. | Include approved art in the visibility predicate; scope biography identity, not text edits. Test a newly pictured figure with no legacy design. |
| `src/ui/rail/PersonalPanel.tsx` | Historical player face 84px. Custom uses Likeness. | Supply scenario identity. Leave custom designs and uploaded photos alone. |
| `src/ui/paint/PlayerPortrait.tsx`, `src/ui/rail/OfficerTiles.tsx`, `src/ui/rail/Officers.tsx` | Historical player as president/officer or self agent at 28, 30, 50px. | Thread presentation-only scenario context through callers; preserve name and accessibility. |
| `src/ui/paint/plungerFaces.ts` | Calls baronSitter to reserve root photos and prevent a baron and plunger sharing a face. | Keep photo reservations and legacy behavior; never turn paintings into plunger assets. |
| `src/ui/paint/photos.ts`, `src/ui/paint/sitters.ts`, `src/ui/paint/PortraitStudio.tsx` | Legacy photo gallery and saved portrait codes still load root JPEGs. | Keep JPEGs, gallery order/identity and save formats unchanged. |
| `src/sim/rail/player.ts` | BARON_PORTRAITS designs and PlayerProfile.baron ID persisted. Japan uses four generic painted sitter IDs. | No state, original ID, traits, cash, class, random seed, or save migration changes. New art is a **render-time** lookup. |

### Identity and chronology blockers

- **Forbes collision:** American John Murray Forbes (born 1813; John Murray in `SITTER_NAMES`) appears in four campaigns; British James Staats Forbes (born 1823, arrives 1861) uses the same `forbes` ID in Railway Interest. Existing root `forbes.jpg` and biography lookup resolve to the American. Proposed art keys `forbes` and `forbes-james-staats`. Where historical context is available, resolve by scenario + ID; if context is absent, do not display a plausible-but-wrong portrait. Retain game IDs and all simulations. Do not claim the British portrait is cleared: [separate NPG record](https://www.npg.org.uk/collections/search/person/mp01628/james-staats-forbes?displayStyle=thumb). Seek an image nearer 1861; the known later photos are not age matches.
- **Age variants:** four multi-campaign people have 15+ years of modeled entry age difference (John Murray Forbes 33–52, J. Edgar Thomson 39–63, William B. Ogden 42–59, James Guthrie 48–73). Plan at least one earlier and later career rendering for each, conditional on available reference evidence. Use age on the campaign start/arrival or succession year, not simulation year; no dynamic aging or save changes. One primary portrait per identity first (124 minimum), four additional variants proposed (128 total if one extra each). Add variants rather than treating a younger face as a distinct identity. Year minus birth year gives approximate age (birth month/day may make it one year lower). 20th-century Japan/Britain/Germany arrivals must wear clothing appropriate to the actual modeled era; no forced Victorian costume. Avoid treating titled people (e.g. Lord Stalbridge, Viscount Emlyn) as identified solely by title: verify name, dates, titles of the correct holder.
- Some authored scenario people (especially Pacific and British later arrivals) are not currently selectable or have no biography. Inventory them, but do not expand playability or add biography text as part of an art upgrade. Unresearched or no surviving likeness: keep fallback/initials, record unresolved, never pass generic or fabricated likeness off as accurate.

## P5B — Historical portrait production priorities

### Pilot: complete the Trunk Line Wars roster (11 people, seven playable)

This gives one coherent completed campaign once integrated and provides recognized likenesses and lesser-known faces for a realistic style check. The following are **research leads**, not clearance to copy restricted modern scans. The repo JPGs are supplemental, not the sole identity evidence.

| Historical figure | ID | Target year / approx. age | Reference lead |
|---|---|---|---|
| Cornelius Vanderbilt | vanderbilt | 1865 / 71 (playable) | [Catalogue or archive](https://www.loc.gov/item/2004664073/) — Brady daguerreotype (1840–60 date range); LOC rights advisory and later-age evidence to check |
| Dean Richmond | richmond | 1865 / 61 (playable) | [Catalogue or archive](https://rlhs.org/WP/wp-content/uploads/nl27-4.pdf#page=21) — R&LHS bulletin identifies 1866 Harper's Weekly portrait, p. 589; locate original scan and verify reproduction before use |
| Daniel Drew | drew | 1865 / 68 (playable) | [Catalogue or archive](https://npg.si.edu/object/npg_S_NPG.78.40) — Smithsonian NPG c.1875 photograph CC0; repository JPG as additional visual check; seek c.1865 reference |
| J. Edgar Thomson | thomson | 1865 / 57 (playable) | [Catalogue or archive](https://npg.si.edu/object/npg_NPG.81.M1499) — Smithsonian Mathew Brady studio c.1860–70 CC0, period match |
| John W. Garrett | garrett | 1865 / 45 (playable) | [Catalogue or archive](https://www.nps.gov/people/john-w-garrett.htm) — NPS identifies LOC portrait of the railroad president born 1820; corroborate actual date and rights, distinguish grandson |
| LeGrand Lockwood | lockwood | 1865 / 45 (playable) | [Catalogue or archive](https://lockwoodmathewsmansion.com/history/legrand-lockwood-nyse/) — Museum has named images; obtain original 19th-century source with permission/open rights before generation |
| John Murray Forbes | forbes | 1865 / 52 (playable) | [Catalogue or archive](https://commons.wikimedia.org/wiki/File%3AJohn_Murray_Forbes_%281813%E2%80%931898%29%2C_c._1851.png) — Seth Wells Cheney c.1851 crayon portrait published 1911, marked US public domain; use as early age reference and locate later photo |
| Jay Gould | gould | 1867 / 31 | [Catalogue or archive](https://www.loc.gov/resource/cph.3c04428/) — LOC portrait 1865–1892; no known restrictions, date broad; locate younger evidence for 1867 |
| James Fisk | fisk | 1867 / 32 | [Catalogue or archive](https://npg.si.edu/object/npg_NPG.76.74) — Smithsonian photograph record identified via Learning Lab; confirm item date and rights |
| Thomas A. Scott | scott | 1874 / 51 | [Catalogue or archive](https://www.si.edu/object/thomas-alexander-scott%3Anpg_S_NPG.78.46) — Smithsonian c.1870 lithograph CC0; corroborate repo photo |
| William H. Vanderbilt | wh-vanderbilt | 1877 / 56 | [Catalogue or archive](https://npg.si.edu/object/npg_S_NPG.78.202) — Smithsonian CC0 photograph candidate; date and original record verify before generation |

### Next batches
1. Remaining 30 distinct playable people, prioritizing all five Japanese starters (currently generic stock portraits), then localized US, British and German campaigns. Commission distinct period-appropriate portraits referencing the inventory. Japan starters have NDL records (Shibusawa, Iwasaki, Yasuda, Fujita, Matsumoto); review the actual images and dates.
2. Remaining 83 non-playable historical rivals/successors/arrivals after the four later Trunk Line Wars portraits. Group by campaign and first appearance era. Include four early/late variants as separate deliverables after the primary likenesses.
3. Keep the custom portrait expansion P4C4 deferred until the player approves this work. Any 16 non-roster gallery figures, corporate insignias, extra biography illustrations, and fictional sandbox rivals remain separate future decisions.

### Reference and art acceptance criteria

- Search primary institutional collections first: Library of Congress, Smithsonian NPG, state and railroad historical societies for US; UK NPG, National Railway Museum and local archives for Britain; Bundesarchiv/Deutsche Digitale Bibliothek and regional/company archives for Germany; National Diet Library portrait collection and corporate archives for Japan. Use historical published prints or openly licensed original records where necessary. Record person, dates, original artist/photographer, original publication date, item/archive ID, rights statement, direct record URL, reference image used, target game year, confidence, reviewer and approval. Rights must be verified at actual item level; search listings/modern reproductions or uncertain provenance are only leads.
- For single hard-to-find portraits require at least one authentic dated/attributed reference or leave uncommissioned. Cross-check with a second independent image where practical; do not equate a caricature, unlabeled print, later-life photograph, or a stock/generic sitter with a literal likeness. If only later-life art exists record the age adjustment as an interpretation and request approval.
- Match the five approved event illustrations and the 361 stock portraits: semi-realistic painterly flat 2D, muted earth tones, subdued brushwork, warm neutral light, historically appropriate tailoring, distinctive brows, hairline, facial hair, proportions and expression based on the source. No 3D, no VGA pixel art, no photograph simply recoloured, no stock identity substitution. Keep variation subtle; avoid dramatic scenery, ornate frames, text or modern garments unless historically appropriate to a 20th-century appearance.
- Master 600×720 (or higher same 5:6 ratio); release 300×360 WebP, integrated opaque subdued background in the artwork, target roughly 30–80 KB subject to quality; no alpha cutout or cosmetic layers required for historical likeness. Likeness uses 5:6 window with object-fit cover, so retain margins around crown, chin and shoulders, eyes toward upper third. Preview at 28/30/32/50/70/84/110px; a recognizable silhouette and readable face matter more than tiny details. All assets self-contained offline, no hotlinks.
- Store individually approved assets in `src/assets/portraits/historical-painted/` with unique, stable art key (variant suffix only when needed). Attach side-by-side historical reference and painted candidate sheets for user approval; distinguish sources from newly generated art. Do not install candidates until accepted. No generation in P5A.

## P5C — implementation and regression validation

1. Add only approved images and source manifest. Establish context-aware art resolution before files sharing a legacy ID are introduced. Preserve historical-photo fallback, but no named historical portrait should intentionally resolve to a different person's image when context is known.
2. Add targeted tests for explicit historical illustration priority, exact ID/context matching, distinct Forbes identity, chronology variant selection, old gallery fallback, missing art and biography visibility, custom and legacy save compatibility, untouched NPC/plunger reservations. Where scenario context is not known, use a safe fallback.
3. Smoke-test desktop and mobile historical picker, biography, private life, officer/president self, and agent self portraits. Test offline standalone HTML, save and reload a historical player, new custom character and existing custom save, NPC and agent behavior, unchanged roster counts and starting characteristics. Check no broken image or console error and no main modifications; PR per approved batch, CI before merge.
4. Compare before/after asset list, game save serialization and deterministic mechanics. Reuse existing graphics checks instead of adding new gameplay. Report actual completed artwork/remaining unresolved references after each batch.

**P5A exit criteria:** inventory of historical roster and current artwork completed; identity collision and renderer paths documented; 11-person pilot scoped and reference leads recorded. No historical assets have been generated or integrated yet. Review the plan and approve P5B before generation.
