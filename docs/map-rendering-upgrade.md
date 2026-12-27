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

## M3 — station throats and hub approaches

Busy stations are detected from actual ordinary railroad approaches (at
least three arms and two distinct neighboring stations), not city population
or hard-coded Chicago coordinates. Each participating track meets the existing
city marker; close approach bearings are grouped and crowded lines fan apart
with smoothly eased lateral shifts. The fan is restricted to 32 map units
or 42% of each segment's length per end, with shorter approaches receiving
less spacing. The original path outside those local portions remains intact.
The fan uses the existing rendered path so routes with historical waypoints
and shoreline curves retain their course. Near water the fan is reduced,
and center corrections that need a shoreline bend use the existing local
shore router. Detailed shoreline geometry remains M4.

External/inset station endpoints and ordinary M2 through stations remain
unchanged. Spur branches continue to attach to their rendered parent lines;
spur-only approaches are not separately fanned. No synthetic network edges,
new routes, color changes or decorative connector paths are added. The same
individual segment path serves control, traffic, route, works and hit layers.
The Chicago browser review asserts that every ordinary approach meets the
city marker within SVG rounding tolerance and remains selectable via its own
path; it captures overview, zoom and traffic screenshots for visual review.

## Next phases
- M4: shore routing and curve refinement, checked against land/water.
- M5: visual review across campaign maps, including small layouts and overlays.
