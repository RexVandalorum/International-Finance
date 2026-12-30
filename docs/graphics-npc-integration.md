# P3B NPC portrait integration
Uses the existing intact 60-portrait catalog. No new art or changes to simulation RNG, economics, recruitment, or player abilities.
- Newly generated railroad, works and steamship officers store a version-two PaintedPortrait design on their Executive record, using the existing candidate key and age at recruitment. Board picks and direct hires retain that exact record. Self-held offices keep the normal icon; old officers without artwork resolve a stable legacy fallback.
- Press, detective, attorney, wire and fictional lobbyist roster choices use stable seed/scenario/roster IDs. The same design appears in the choice and the employed tile, survives saved games, and is reused on rehire. Organizational options depict a fictional representative. Historical lobbyist Thurlow Weed uses his approved painting in the hiring list and employed agent tile, matched by both ID and name. Ward retains his icon/name pending source clearance. Bodyguard groups, banks and brokerage houses retain icons.
- Shared officer cards, occupied tiles and board team recommendations display portraits. Reports and event popups remain unchanged; no mechanics or schema version bump.
- Current staff are described as men in game data, so NPC selection uses male paintings.

## Names and faces from one origin (Nick's decision, Dec 22 2026)
Every generated officer, construction company man and legislator is first given an origin
(Yankee, Knickerbocker, Pennsylvania Dutch, Scots-Irish, Southern, Irish, German, Jewish,
Scandinavian, Freedman, English, Scottish). The origin picks both his name and his face, so the
two always agree. `src/sim/rail/peopleOrigins.ts` holds the name pools, which catalog ancestries
each origin may wear, and `originWeights(scenario, year)`, the mix by region and decade (no
Irish or German names in an 1840 boardroom, more by the 1870s, carpetbaggers and a few freedmen
in the Reconstruction South). Agents for hire are drawn from the scenario's opening year so
their faces stay fixed all game. The player's own baron is not limited in any way.

## Adding portraits (for the art batches)
1. Add the sitter to `PAINTED_SITTERS` (portraitDesign.ts) with its gender and age band, and
   its image as `src/assets/portraits/painted/sitter-NN.webp`. IDs are append-only.
2. Tag it in `TAGS` (portraitCatalog.ts). The ancestry tag is what NPCs use: an untagged
   ancestry is never given to a generated person.
3. Nothing else. `pickCatalogFace` uses the whole catalog, so people created after the art
   lands can get the new faces. Officers already hired keep the face saved on their record.
   Agent rosters and officers from old saves use only the first 60 sitters, so they never
   change face when art is added.
4. Most useful gaps: European men of every age band (the Northern and British pools draw almost
   only on these 18 faces), then African and Middle Eastern men in the elderly band.
5. Watch the size: the playable link is one file capped at 16 MB and the build is about 15 MB.


## Politicians on the state panel
Governors, Speakers, committee chairmen, named members and bosses each wear a catalog face that
suits the origin of the name (`politicianFaces` in `src/sim/rail/politicians.ts`), different from
everyone else's in the same state. To give a real boss his own painting, add
`src/assets/portraits/politicians/<boss id>.webp`, with the id from `bossData.ts` (for example
`tweed.webp` or `conkling.webp`). Nothing else is needed.


P6D integrates 13 approved political boss paintings and Thurlow Weed. See [political portrait provenance](portrait-p6d-political-provenance.md) for the full source and hold register.
