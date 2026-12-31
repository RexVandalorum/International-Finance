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
