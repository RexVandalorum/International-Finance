# PE5 — calibrated portrait studio integration

This phase integrates the approved PE4C artwork and occlusion calculations into
New Game → Make your own, as an alternative to the original Painted catalog.
No raster assets are changed or duplicated. The default remains the catalog.

- Portrait age is computed from the campaign-entry year and selected birth year.
  The calibrated pool is three men (young, middle-aged, elderly) and one
  middle-aged woman. Other ages/genders and ancestry choices remain available
  in the existing catalog. No ancestry is inferred or claimed for these bases.
- Hair, facial hair, pigment, face dimensions, backdrop, cloth, eyewear,
  ornament, independent fit, orientation, resets and randomize are retained.
  Mesh debugging and calibration controls are not exposed to players.
- A version-1 studio recipe (under 800 JSON characters) is persisted alongside
  the catalog fallback. An unknown/malformed recipe uses the existing fallback;
  asset failure is nonfatal. Neither encoding nor rendering changes game state
  or the simulation RNG. No raw bitmaps are saved. Old portraits remain valid.
- The seeded art-only generator is provided for future NPC use; existing NPC,
  agent, officer and historical portraits are not switched over in this phase.
- The game uses the same validated assets and PE4C geometry. WebP URLs are handled
  by Vite in web, desktop, and single-file builds. Composites are cached in memory
  (up to 24), not stored in saves.
- Browser tests compare all four sitters with PE4C pixel-for-pixel, then exercise
  New Game through Private life in the offline game at desktop and mobile sizes.
  Unit tests cover recipe validation, bounds, seeded art and save/code round trips.
  Review the CI artifact `iron-barons-PE5-playtest` for the offline game and screenshots.

Next approval gate: broaden the calibrated base pool, especially young and
elderly women and diverse ancestry, before enabling custom random NPC portraits.

## PE5B grooming fit refinement

The full-beard source mesh's middle row now follows its actual transparent
lip opening (120/283 of the cropped image) and the lower side anchors give
the jaw more natural coverage. Existing artwork is reused.

In the game's custom studio, **Adjust hair / beard** opens a larger preview
with nine draggable points. Select Hair or Facial hair independently; drag
with mouse or touch, or focus a point and press arrows (Shift for 5px).
Reset alignment affects only the selected layer. Done hides the grid, not
the edits. Each layer stores bounded offsets for its current style (±28
reference pixels; invalid or nearly folded triangles are rejected).
Changing a style resets that layer's fit. Version-1 recipes without the
optional fields continue to work; adjustments are preserved in save files
and portrait codes, including mirrored and morphed faces. The grid is
never included in the final portrait.

## PE5C expanded fictional sitter library

Twenty-four new original generated 360×480 WebP base paintings (six per group:
European, African, Indian/South Asian and East Asian) provide every combination
of young, middle-aged and elderly adults, male and female. The four previous
bases remain supported, with identical geometry and default recipes. These are
fictional concepts, not reconstructions or references to historical people.
Bald/shaved base art deliberately avoids baked-in grooming. Each painting has
individually measured feature, scalp, mouth, ear and garment landmarks; the
existing face morph, hair/beard mesh overlay, color and finish tools apply.

Choose ancestry and then a face thumbnail. Age continues to derive exclusively
from birth year and campaign entry. Selecting a new base resets the recipe so
another sitter's manual fit is never transferred. Choosing the catalog remains
available. The stock fallback prefers matching ancestry where possible.
No simulation, NPC assignment, save schema or historical asset changes.
The existing seeded art-only generator accepts all 28 IDs; use in NPC selection
remains a separate phase.

CI tests all 24 additional age/gender slots, asset IDs, geometry, persistence
and the integrated desktop/mobile editor. The native review checks default
and alternate grooming, background, clothing, ornaments and eyewear.

## PE5D beard angle and period grooming

Eight new original painted transparent hair layers: close-cropped tight coils,
full natural curls, sleek straight side part, straight center part, natural
coiled updo, small-braid crown updo, sleek center-parted low bun, and sleek
side-parted chignon. Four men's and four women's new styles supplement the
existing choices. The game and seeded art-only randomizer offer separate
gender-specific lists; ancestry does not restrict available hair textures.
Newly selected expanded faces have suitable initial hairstyles, and existing
explicit version-1 recipes retain their IDs (including legacy cross-category
hair selections). Art generated for this project, cropped to transparent
WebP, no external likenesses. Each style has its own hairline/temple fit.

Full beard geometry uses level rows and straight columns; a smooth central
upper-beard compression clears the nose without distorting the mouth aperture
or sideburns. Beard adjustment points link by row/column rather than rotating
individual triangles. Side columns resize, center column translates, rows
adjust height. Previously stored skewed beard offsets are projected to the
linked grid; hair and other facial-hair meshes retain individual adjustment.
Color labels describe the natural painted shade rather than “Original”;
internal IDs and pigment treatment remain unchanged.

The PE5 workflow exercises sex-specific menus, color labels, new hairstyles,
linked beard fitting and in-game rendering, and includes a hairstyle review
sheet in the standalone playtest artifact. No changes to gameplay, historical
portraits or NPC portrait assignment.

### PE5E — expanded male library and accessories

Fifteen additional fictional painted male sitters (two European and one African, South Asian, East Asian per age) bring the studio to 43 faces. Each has individually measured grooming, face and finish anchors. Female library unchanged. Six new transparent painted accessories: gold monocle, tortoiseshell spectacles, pearl stickpin, white carnation, Albert watch chain and navy ribbon. All are optional; color label changes preserve established serialized IDs. No game rules or historical portraits changed. The PE5E review sheet is generated alongside the offline playtest.

### PE5F — visual portrait controls

New Game starts with European ancestry in both portrait modes (the selection remains freely changeable). Base face thumbnails are image-only with accessible names and tooltips. Hair and facial hair selectors show existing painted component art in compact tiles; their respective color selectors show square palette swatches with tooltips. Selection uses the same recipe IDs, fit resets, gender-specific choices and color matching behavior. The two portrait mode cards feature original painted album and artist's easel illustrations, bundled offline with the game; no gameplay or portrait geometry changes.

### PE5G — Middle Eastern and Indigenous American sitters; close-shaven hair

18 new original fictional paintings bring the custom studio to 61 base faces and cover all six existing catalog ancestry categories. Middle Eastern and Indigenous American each have two male and one female choices in every age band; existing sitters unchanged. Each face has measured eye, ear, nose, lips, chin, scalp and garment anchors. A new close-shaven textured buzz cut is placed between bald and close-cropped tight coils in the male hairstyle tiles. Its transparent painted texture, soft hairline and separate scalp-hugging mesh preserve the existing color, face morph, mirror and adjustable fit controls. All portrait recipes keep their version and old IDs; no game rules or NPC assignments changed. The playtest includes both the new face review and bald/buzz/coils comparison sheets.

### PE5H — character creation layout and catalog clothing tint

- Gender buttons share the same accessible icon picker between the two portrait modes; catalog pagination and random selection follow the icons, and studio arrows select adjacent base faces. Studio Random retains its existing meaning (randomize the current face's recipe).
- Year of Birth has a compact, read-only actual age display; the portrait header only shows the age band. Family precedes Schooling. The illustrated options are original, fictional 19th-century scenes, generated for this project as one 4×3 painted atlas (2027-01-01), then split at cell boundaries and converted to 132×132 WebP files under `src/ui/paint/art/upbringing/`. Each uses the existing country-specific name, ID, and full gameplay effect tooltip. The unselected option remains available. These shared illustrations represent the choice rather than documenting a specific country or historical person.
- Mode cards follow the divider. Menu names are title-cased for display without changing any recipe/filter IDs. Painted Period Cloth means the garment colors in the base painting, not one fixed dye.
- The stock catalog garment tint now uses a source-aligned feathered mask, fading over the shoulders while protecting the central neckline and face; framing and mirror still act on the whole figure. The custom studio's individually calibrated garment masks remain unchanged.
- The offline smoke test covers the painted choice tiles and their tooltips, identity layout and age transitions, icon selection, both navigators, and the revised Cool Slate mask, in addition to the existing portrait recipe and gameplay checks.
