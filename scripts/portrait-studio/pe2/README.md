# PE2 — grooming studio (review prototype)

Extends the approved PE1 lab without changing it, the 361 production catalog portraits, historical paintings, NPC generation, saved games or game mechanics.

## Try it

Run from repository root:
```sh
python3 -m http.server 8765 --directory scripts/portrait-studio/pe2
```
Open http://localhost:8765; or generate a self-contained offline review:
```sh
node scripts/portrait-studio/pe2/build-review.cjs portrait-grooming-review.html
```

Seven scalp hairpieces plus bald/shaved; five facial-hair pieces plus clean-shaven. Six new original painted pieces: short curls, receding hair, braided crown, handlebar mustache, pointed goatee, muttonchops. The six approved PE1 components and four neutral sitters are reused unchanged (same Git blobs). All are fictional artwork; source was the PE1 asset sheet as style reference. No real-person image or external source used. Each component has been extracted from the new transparent source sheet; masters preserved in the working checkpoint.

Independent original, black, dark brown, brown, auburn, blond, grey and white choices for scalp and facial hair. Color is mapped from robust luminance percentiles on opaque grooming pixels, maintaining shadows and strand highlights; no face/skin pixels are recolored. A small alpha-only edge blend softens component outlines. Color changes cannot move the registration mesh. Matching colors is optional. The elderly starter uses matched grey by default. Each style has its own calibration; drag/reset remains tied to individual style and sitter. Goatee and chops use their own lower-face and cheek geometries.

## Checks

- Node geometry and grooming tests: `node --test scripts/portrait-studio/pe2/*.test.mjs`.
- Optional native canvas contact sheet: `node scripts/portrait-studio/pe2/render-review.cjs` with @napi-rs/canvas.
- Browser regression: `node scripts/portrait-studio/pe2/smoke.cjs` with Chromium/Playwright (hosted CI installs them). Tests 152 unique style combinations, 304 orientations, eight independent colors per layer, color isolation by region, disabled controls, match, drag/reset, export, responsive and offline behavior. Browser proof is recorded in the PR checks rather than inferred from the local render.
- The workflow retains the entire PE1 regression suite in addition to PE2. No browser dependency is installed into the game package.

## Approval gate

This is a visual review prototype, not yet production-approved art. All four bases are frontal and some unusual style combinations remain deliberately available for testing. Full beard and muttonchop blending can still appear more sharply defined than the original hand-painted portraits, particularly with white hair. Further painting, sitter-specific correction and compatibility review remain possible. Complexion and facial structure editing are PE3, clothing and accessories PE4, production UI/save compatibility PE5 and expansion of bases PE6.
