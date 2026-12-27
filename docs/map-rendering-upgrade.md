# Railroad atlas rendering upgrade

## M1 — coherent strokes and zoom

The main railroad map now limits track ink to 1.25 screen pixels per original
map unit once the view is sufficiently magnified. A standard single track tops
out at 3.75 CSS px; double track at 5 px, selected standard track at 6.25 px.
Broad gauge retains the divided stroke and traffic retains its relative width
encoding. Overview and unzoomable map sizes retain the original map-unit widths.
Solid lines use round ends and joins. Exterior and unfinished dashes retain
butt ends and scale with track ink. Paid work overlays keep their exact
pathLength-normalized progress; invisible interaction strokes scale too, with
a minimum width equal to the visible stroke for heavy traffic.

Rendering only: path geometry, segment keys, railroad/controller colors,
filtering, construction progress, gauges, routes and the simulation are
unchanged. This intentionally does not join displaced corridor endpoints:
at high zoom those gaps will be more visible until M2/M3.

Pilot: Chicago and the Great Lakes on The Trunk Line Wars. Regression tests
cover overview and zoom caps, style semantics, original Chicago path, broad
gauge and construction. The map browser check captures overview and Chicago
zoom and checks actual on-screen widths and path identity before/after zoom.
The same renderer applies across campaign maps; there is no scenario-specific
special case.

## M2 — corridor alignment and endpoint continuity

Ordinary parallel tracks have a deterministic railroad-ID lane order and
7 map-unit spacing. Adjacent shared corridors retain their physical order
through diagonal changes. At an unambiguous through station (two ordinary
arms for the same company, facing sufficiently opposite directions), both
segments share a common endpoint with a short taper back to their corridor
offset. When a competitor joins or leaves the corridor, the continuing
railroad remains connected. New common endpoints are pulled toward dry
station centers if necessary; spur anchors follow the parent rendered curve
rather than its unsmoothed guide. Edge/inset station joins, sharp reversals
and same-company multi-arm junctions are intentionally left for later layout.
 
No roads, ownership, route costs, topology, build rules, segment identifiers,
or click-target semantics are changed. Existing shore avoidance and track
styling remain in use. M2 is global and is exercised by pure geometry tests,
actual campaign endpoint assertions, and the Chicago browser review inherited
from M1. Detailed junction geometry and shoreline detours are M3/M4 scope.

## Next phases
- M3: draw clean hub approaches and continuous station connections, preserving
  individual railroad identity and independent selection.
- M4: shore routing and curve refinement, checked against land/water.
- M5: visual review across campaign maps, including small layouts and overlays.
