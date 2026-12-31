# PE4 — Portrait finishes and accessory fitting (PE4C ear-contact refinement)

Review prototype extending PE3, with its four fictional painted sitters, 12 grooming pieces, five skin-tone presets and 11 facial adjustments unchanged. This is not installed into the game.

## Try the editor

From repository root:
```sh
python3 -m http.server 8765 --directory scripts/portrait-studio/pe4
node scripts/portrait-studio/pe4/build-review.cjs portrait-finish-review.html
```
The second command builds a self-contained offline HTML including all 26 game-sized WebP assets.

## Finish options

- Six coat/dress colors: original, charcoal, midnight navy, tobacco brown, dark olive, oxblood.
- Five backdrops: original painting plus industrial office, olive drapery, slate studio and private library.
- Eyewear independently from pins/brooches: no eyewear, gold wire spectacles, steel wire spectacles, gold oval pince-nez; no ornament, burgundy rosette, ruby stickpin, cameo brooch.
- Fit adjustments are optional and bounded: ±12 reference pixels horizontally and vertically, 85–115% size. Each accessory group has an independent reset. Reset finish leaves face and grooming alone. Random finish does not change the sitter, face or grooming.
- The painted sitters have separate calibrated silhouette paths and garment-only masks. Background replacements are composited behind the morphed subject, not warped along with the face. Garment tints preserve luminance variation and details in the original artwork; original background and garment remain byte-identical when unmodified.
- Lens centers are registered to morphed eye locations with a rigid similarity transform, so metal frames cannot fold or stretch independently. Lapel/cravat/collar anchors are per sitter; ornaments are drawn after face deformation and before the final mirror transformation. The optional manual offsets apply in original portrait coordinates and move consistently when mirrored. PE4B splits the original painted spectacle fronts from their short downward temples at render time: the gold/steel arms independently connect the actual hinges to measured, morphed upper-ear anchors. Visible hair occludes only the arms, not the rigid lens fronts. PE4C further separates the upper inner ear ridge from the concealed physical endpoint, clips the visible arms at the ridge and removes round end-cap overhang. The original pince-nez remains armless. No new or altered raster assets.
- Clean 360×480 PNG export; no meshes in the exported image.

## Art source and asset provenance

All 10 new WebP assets are original generated paintings from the existing original PE3 neutral sitter as a style reference, not photographs or third-party references. Two original art sheets were generated on 2026-12-30 (four empty interior/studio backdrops and six isolated transparent period accessories). The source files were retained in the project working checkpoint, cropped to individual assets, resized to portrait dimensions or up to 320 px for accessories, and encoded to WebP with alpha for accessories. No external historical portrait or proprietary game asset is used. The 16 original PE3 asset blobs are reused exactly.

| File | Subject | Source |
|---|---|---|
| bg-office.webp | Walnut industrial office/window | Backdrop sheet top-left |
| bg-drapery.webp | Olive drapery | Backdrop sheet top-right |
| bg-slate.webp | Slate painter's studio | Backdrop sheet bottom-left |
| bg-library.webp | Private library | Backdrop sheet bottom-right |
| acc-gold.webp | Round gold spectacles | Accessory sheet top-left |
| acc-steel.webp | Round steel spectacles | Accessory sheet top-middle |
| acc-pince.webp | Oval gold pince-nez | Accessory sheet top-right |
| acc-rosette.webp | Burgundy rosette | Accessory sheet bottom-left |
| acc-stickpin.webp | Ruby stickpin | Accessory sheet bottom-middle |
| acc-cameo.webp | Cameo brooch | Accessory sheet bottom-right |

## Validation

- `node --test scripts/portrait-studio/pe4/*.test.mjs` verifies masked pixels, fit clamping, default state isolation, rigid lens registration across all four sitters and individual/combined face extrema, and ornament anchors.
- `node scripts/portrait-studio/pe4/render-review.cjs` (optional, @napi-rs/canvas) renders 184 finish combinations, four bare-head silhouettes, a twelve-portrait comparison and six cloth swatches.
- Workflow runs previous PE1, PE2 and PE3 browser checks unchanged plus PE4 browser checks for 120 cloth/backdrop and 64 accessory combinations, shape-adaptive eye and ear registration, 64 visible-contact and 64 concealed-ear pixel checks, independent fit, reset, mirroring, clean export, mobile sizing, and completely offline standalone HTML.

## Approval gate

This phase changes clothing color, not tailored clothing shape. The four sitter silhouettes are manually calibrated; expanding to other base artwork requires new masks and landmark calibration. The temples reach the measured inner ear ridge without painting over the outer ear, even as facial geometry changes; extreme manual frame offsets can still look unusual, but the attachment points remain connected and the controls permit fine corrections. For PE5, integrate only after visual approval, with stable versioned portrait recipes, legacy-save fallback, seeded NPC generation hooks and no gameplay changes. Production art and existing historical portraits are untouched.
