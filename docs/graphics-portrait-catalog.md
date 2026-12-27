# Portrait catalog (replacement for P2B/P2C)

New custom characters select intact hand-painted faces. Do not merge the experimental
grooming-overlay branches. Keep historical Baron and existing saved portraits rendering
through the unchanged Likeness renderer and production v1/v2 design format.

## Catalog
The existing 60 fictional paintings are tagged by age, gender, hair color, hairstyle,
facial hair and provisional fictional ancestry design categories. These are art-production
labels, not claims about real persons; review uncertain labels during future art production.
Hidden hair and unclear ancestry are left untagged where appropriate. Indigenous American
is available as a filter but has no deliberately authored portrait yet. All filters are
strict intersections; empty combinations are explicit, never silently substituted.
Age is calculated from the character's arrival year and birth year: 20–34 young,
35–59 middle-aged, 60–80 elderly. Age and gender always apply to the player.
Portrait finishes (backdrop, clothing tone, accessory, framing and flip) remain independent.

## NPC API
Use generateCatalogPortrait(seed, immutablePersonId, role, filters), then persist the returned
v2 portrait on creation. Undefined means no eligible stock image. Never change the simulation
RNG or infer ancestry from a name, income or occupation. GeneratedCharacterPortrait accepts
catalogFilters for preview/rendering. Agent/officer game integration is deliberately deferred.
The initial generator freezes the 60-entry pool; future editions should use explicit revisions
and stable asset IDs.

## Artwork expansion (last phase)
1. Approve catalog layout, exact filtering, persistence, empty state and NPC generation.
2. Review tags with art direction; prioritize empty age/gender/ancestry combinations.
3. Generate intact portraits in batches using the approved flat, hand-painted 19th-century
   style, neutral lighting, period clothing and consistent framing/transparent cutouts.
4. Use catalogCoverage() to audit 36 age/gender/ancestry cohorts. Six to eight per cohort alone
   needs 216–288 portraits; six to eight per full combination of all hair filters would be far
   larger. Prioritize historically plausible/common combinations; further generation is driven
   by measured gaps rather than duplicates or forced impossible combinations.
5. Test all assets, intact hair and facial hair, cloth tint, backdrop and accessory fit; append
   IDs without changing existing designs. Do not generate additional artwork before approval.

## Accessory fitting

The 361 existing painted sitters have individual ornament anchors reviewed on the
actual 300 × 388 transparent artwork (coordinates are in the standard 300 × 360
top-aligned bust crop). For future sitters, add anchors in portraitOrnaments.ts and
review them with all three pins/brooches. The ornament shares the sitter's cover,
zoom and mirror transform, so it follows the clothing rather than the mount.
A close crop may naturally hide a low lapel pin. Players can nudge the position
using small directional buttons that appear only when an accessory is selected;
reset position restores the art's calibrated anchor. Saved manual placement is
optional v2 metadata tied to the selected sitter, and is discarded when the
sitter changes. Old saves use the calibrated default. No demographic tags,
artwork bytes, portrait generation RNG or gameplay values change.
