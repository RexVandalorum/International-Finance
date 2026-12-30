# PE1 — portrait alignment lab

Standalone experimental player portrait tooling. Not bundled by Vite, not referenced by the game, and not a save format. All 361 catalog sitters, historical portraits and NPC generation remain untouched.

## Open the pilot

From repository root:
```sh
python3 -m http.server 8765 --directory scripts/portrait-studio/pe1
```
Open http://localhost:8765. Choose one of four frontal fictional base paintings, select a hairstyle and facial hair, and optionally turn on the mesh inspector. Drag the gold control points to adjust a single sitter/style fit, reset it, copy calibration JSON or export the current portrait PNG. Mirroring transforms the entire preview. Calibration edits live only in the review session, not player saves.

To build a standalone offline HTML with the same art embedded:
```sh
node scripts/portrait-studio/pe1/build-review.cjs portrait-review.html
```

## Geometry

A nine-point mesh is sampled in the transparent component space and registered to measured points in each 360×480 unmirrored base painting. Hair has crown, hairline/temple and ear rows; mustaches and beards use separate mouth/jaw geometry. Eight affine triangle patches preserve local alignment better than the prior single bounding rectangle. Folded or invalid source/target meshes are rejected. Mesh points can be tuned independently for each sitter and style in the preview. The compositor is intentionally 2D and offline.

## Art / verification

Four new original fictional AI-painted base portraits and six new AI-painted transparent hair pieces; existing approved sitter 01 and Garrett artwork were used only as artistic style references. No external source, real-person likeness, or photographic material was used for new identities. The asset sheets were divided into individual WebPs; originals were preserved in the working checkpoint. No game art has been replaced.

- `node --test scripts/portrait-studio/pe1/mesh.test.mjs`: geometric mapping/fold rejection.
- Optional canvas review with `@napi-rs/canvas`: `node scripts/portrait-studio/pe1/render-review.cjs`. All 50 base/grooming combinations render in both mirror orientations. Includes a labeled visual review sheet (generated locally; not part of production bundle).
- Optional browser smoke: start the local server above; run `node scripts/portrait-studio/pe1/smoke.cjs` with Playwright and a local Chromium installation (`CHROME_PATH` optional). Browser launch was blocked in the project workspace because the Chromium binary is missing; interactive browser checks remain outstanding.
- Standalone HTML has ten embedded assets and parsed inline script; no runtime network dependencies.

## Gate into PE2

Review the visual results before proceeding. Geometry is substantially improved but these are concept components, not production-quality grooming options. Wide hair silhouettes, beard/cheek blending and matching grey beard color still require art/style-specific calibration. A complete facial landmark schema, hair recoloring, complexion, face morphing, clothing masks, transparent bust/background separation, player editor integration and save compatibility remain later-phase work. The prototype allows deliberately varied combinations to expose problems; approval must be per sitter/style before production. No live simulation or player schema changes.

## Automated browser testing

The dedicated **Portrait alignment browser checks** GitHub Actions workflow runs on pull requests affecting the portrait lab (including draft PRs). It installs a pinned Playwright version and Chromium on the hosted runner, runs geometry unit tests, then exercises all 50 configurations in both orientations plus drag/reset, mirror, diagnostic preview, clean PNG export, randomization, mobile layout and the offline standalone HTML. Screenshots and the generated standalone HTML are uploaded as CI artifacts. No game dependencies or shipping files are modified.

The smoke script starts its own temporary loopback server when `PE1_URL` is not set. Use `PE1_ARTIFACTS` to choose the output folder and `CHROME_PATH` to use an already-installed compatible browser. Local Chromium installation was blocked by environment restrictions (dependency installation required root and browser download returned HTTP 403); use the hosted runner to perform the actual browser verification.
