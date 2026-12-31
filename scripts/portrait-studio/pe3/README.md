# PE3 — Facial structure and complexion pilot

An isolated extension of PE2 using the same four original neutral painted sitters and twelve painted grooming components, all unchanged. No game runtime, NPC logic, saves, production catalog or gameplay changes.

Serve from repository root with `python3 -m http.server 8765 --directory scripts/portrait-studio/pe3`, or build a single offline review file with `node scripts/portrait-studio/pe3/build-review.cjs portrait-face-review.html`.

## Features

- Eleven bounded facial adjustments: face width, jaw width, chin length, cheekbones, eye size and spacing, brow height, nose width and length, mouth width, lip fullness.
- Original complexion plus four subtle relative skin-tone treatments; original eye pigmentation plus brown, amber, green, blue and grey. Masks and conservative shading preserve the painted texture. These tones are relative to each base painting, not universal ancestry categories.
- Local per-sitter facial landmarks govern a continuous deformation. The same warp is applied after grooming layers are composited, including the diagnostic mesh; inverse mapping keeps drag and mirror operations in canonical coordinates. Clothing and distant background do not move.
- Reset face restores only face geometry and pigments. Random face keeps grooming and uses narrower slider ranges; Random also changes grooming. Reset fit remains independent.
- PNG export includes the edited portrait but excludes the diagnostic mesh.

## Validation

`node --test scripts/portrait-studio/pe3/*.test.mjs` covers positive local Jacobians and inverse accuracy at individual and combined extrema, normalization, unchanged clothing/borders, alpha and pigment masks. Browser smoke checks all four bases, 88 slider endpoints, 36 pigment choices, existing grooming combinations, transformed dragging, reset, mirroring, PNG export and offline review. The workflow retains PE1 and PE2 regression coverage. Optional review sheet can be rendered with `node scripts/portrait-studio/pe3/render-review.cjs` in an environment with Chromium and ImageMagick.

## Approval gate

Combined extreme slider settings can look exaggerated; ordinary randomization is limited to ±60%. This is not a full 3D morph or a substitute for additional diverse original sitters, and eye color is deliberately subtle. Hair and beard edges can still require art refinement. Clothing/accessory alignment is PE4; production UI/save compatibility PE5; base expansion PE6. No installation into the live game until approved.
