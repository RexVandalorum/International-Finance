# G4 — Industrial disasters and conflict

G3 was approved. G4 adds the four remaining 1152 × 672 original hand-painted-style WebP scenes: wreck, mine, pinkertons and shot. Wreck also serves sabotage, keeping both existing event mappings and showing ambiguous aftermath; the other scenes depict human concern and non-graphic aftermath or tension. All 26 distinct scenes now have painted versions, covering all 35 registered popups. The 26 legacy PNGs remain available as fallbacks. The earlier G1–G3 WebPs are unchanged.

The existing G1 loader and styling automatically pick up these files: no production code changes, no alterations to IDs, event text, gameplay mechanics, save format, portraits, spending art or the main branch. G4 continues the G3 branch baseline; the independent Step 3J release-gate changes on main are not merged here.

The G4 review fixture includes all 35 current popup IDs, with the five G4 notices first, and uses synthetic visual-review text. The workflow runs typecheck, the full test suite and production build, then packages the game for offline review. It checks that each popup selects the exact expected WebP and matches the established 12:7 dimensions, smooth image rendering and pause/day behavior on desktop and narrow viewports. G4 popup screenshots are included in the Actions playtest artifact.

The event art replacement is complete pending visual sign-off. Optional personal spending/gallery art and lower-priority baron portraits / hybrid portrait creation are outside G4. Main integration requires separate approval.

The full regression suite and focused graphics/build/browser checks run as independent jobs, with an extended regression timeout, so a slow simulation run cannot prevent checking the visual package.