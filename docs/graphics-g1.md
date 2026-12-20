# G1 — Painted event-scene pilot

Five original illustrations in the approved Victorian hand-painted style: charter, opened, strike, fortune, and birth. The images are 1152 × 672 WebP (12:7), preserving the popup aspect ratio. The charter image covers four existing outcomes, so eight of the 35 registered popup IDs use the five new scenes. The other 21 image stems continue to use their legacy PNGs. The new WebP loader prefers a painted image only when present; smooth scaling and removal of the scanline/vignette overlay apply only to painted images. Both sets are embedded for offline play. The original Python artwork generator only writes PNGs and cannot overwrite the WebP files.

The artwork was generated from original approved style references and optimized for runtime display (not new gameplay content). No event IDs, texts, triggers, pause controls, state, balance, or gameplay code were changed. Historical portraits, spending art, maps and icons are unchanged.

Regression: run `npm run typecheck`, `npm test` and `npm run build`. `src/ui/rail/PixelScenes.test.ts` checks the five expected assets and all registered event configurations; existing scandal and pause regression tests remain unchanged. Before approval, visually review the five illustrations in desktop and narrow event windows. Later batches can add compatible WebPs by scene stem and update the pilot test inventory.
