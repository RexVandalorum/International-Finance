# G2 — Corporate, political, and financial event art

G1 was approved. G2 adds seven original 1152 × 672 hand-painted WebP illustrations: won, lost, election, defected, margin, panic and richest. Margin is also used by the cornered popup. Together, G1 and G2 supply 12 of 26 unique scene stems and cover 16 of 35 registered popup IDs. The remaining 14 stems and 19 popup IDs retain the legacy artwork.

No production code, gameplay mechanics, event IDs, popup triggers, text, outcomes, timing, state or save format changes are required. G1's existing loader automatically prefers the matching WebP, keeps the 12:7 aspect ratio, smooth scaling and no scanline overlay, and retains the PNG fallback.

The review fixture includes all 16 upgraded popup IDs and one legacy wedding popup, with synthetic notices distinct from simulated events. The branch's workflow performs typecheck, focused event and pause tests, builds the source, embeds assets into one offline HTML, and checks the 17 notices at desktop and mobile viewport widths with exact asset matching and pause/day preservation.

Baron portraits and the hybrid custom portrait creator remain lower-priority future work.