# G5 — Personal spending and art gallery

The approved G1–G4 visual standard is flat semi-realistic hand-painted 19th-century strategy-game art, with muted colors and no 3D or pixelation. The existing 48 spending/gallery PNGs are kept as offline fallbacks. New WebP tiles map to the existing artwork keys without changing the catalog, choices, price, standing, upkeep, gifts, trip logic, resale, or save schema. Each generic tile uses 440 × 260 pixels (same 88:52 ratio as the existing UI), inline encoding, and smooth browser scaling.

| Batch | Scope | Count |
|---|---|---:|
| G5A | rooms, townhouse, mansion, newport, opera, art | 6 |
| G5B | yacht 0–2, railcar 0–2, trotters 0–2, trip 0–3 | 13 |
| G5C | church 0–3, university 0–3, charity 0–2 | 11 |
| G5D | 18 named gallery paintings | 18 |

G5A replaces six generic illustrations. Newport and opera continue to use one generic image across their existing American and British choices. G5B adds 13 illustrations: three yachts, three railcars, three horses/stables, and four voyages and tours. G5B follows the original shared American/British series IDs and retains the existing fallback mapping; its scenes are primarily American-context generic depictions, as were the original shared images. G5C adds eleven painted philanthropy illustrations: four church donations, four educational endowments, and three charity options, using the same shared series keys. All 30 generic spending illustrations now take precedence over the legacy PNGs; G5D replaces all eighteen named gallery artwork images with authentic public-domain reproductions, retaining each original aspect ratio and using a subtle frame in the existing gallery. A synthetic 1870 review save exposes the Alaska trip, which remains unavailable in earlier actual game years. The G5D source manifest (`docs/gallery-sources.json`) identifies each title, artist, image source, rights statement and any catalog-title/date ambiguity. Art lookup uses the existing WebP-first mechanism; the original PNGs remain available as fallbacks. All images are reduced to a maximum of 540 pixels on their longest side and inlined for offline play. Baron portraits and the proposed hybrid portrait builder remain separate, lower-priority work.

Validation: targeted spending simulation and graphics lookup tests, source build, and offline desktop/mobile spending and gallery browser smoke. No simulation source or gameplay settings are modified. Main remains untouched until explicit merge approval.
