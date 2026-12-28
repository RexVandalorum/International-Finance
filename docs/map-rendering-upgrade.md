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

## M4 — shoreline routing and land-safe curves

Tracks use the exact projected and weathered water polygons used by the atlas,
including the holes that represent islands. The renderer measures contiguous
water exposure across the complete polyline, not just its individual legs.
Broad same-shore crossings use a bounded deterministic land search, checking
each candidate connection against the actual polygon and removing unnecessary
grid vertices with land-safe sight lines. The search has a four-times-distance
limit and a 10,000-node budget; narrow crossings below six map units and
disconnected-island/ferry-like routes remain as drawn if no reasonable land
detour is available. A wet offset endpoint can use a short nearby landing without
moving the marker. Wet interior guide points are bypassed only when doing so
removes a broad crossing. Shore edges are indexed by horizontal strips to
limit the cost of local geometry checks.

Corner cutting now checks each new chord against water, including the rounded
SVG coordinates, retaining the original corner if a new chord would cut
across water. A final check after M3 hub layout repairs broad new water runs
before spurs attach. No station keys, ownership, selection, route calculations,
track mileage, construction costs, gameplay, or London inset layouts change.

Tests cover lakes, bays, island holes, narrow and ferry-like crossings,
dense wet polylines, offshore anchors and land-safe smoothing. The real
Trunk Line Wars Chicago map has an additional contiguous water-exposure
assertion, and the browser workflow captures M4 overview, zoom and traffic.
A global visual sweep, including unusual ferry-like routes and any budget-
limited detours, remains M5 scope.

## M5 — campaign-wide visual review and final polish

Review the actual M4 Chicago artifacts first. The shoreline curves are now
continuous around southern Lake Michigan, with narrow traffic bands retaining
their encoding. A remaining picking issue is corrected by putting transparent
wide click paths in a layer below all visible railroad ink, so they cannot
steal clicks directly on a neighboring painted track. Track identities,
visible styles and interaction meanings stay the same. The map's accessible
name now follows the scenario rather than always naming New York and Chicago.
Direct map consumers restore their scenario projection and cached layouts
respect map stage changes. The Statistician's Office uses a finite whole-map
frame when there are no bands, instead of an invalid empty bounds calculation.

The test-only atlas fixture (not part of the game entrypoint) uses the
production RailMap and FreightMap with the real registered scenarios and
deterministic synthetic traffic. The CI matrix discovers all 15 registered
historical and wider-world sandbox maps, plus late German and Japanese map
stages. For each case it captures overview, hub zoom, traffic, compact
preview and office plate; it checks geometry/key consistency, stroke sizing,
pick-layer order, actual visible-stroke selection where possible, a finite
empty office plate, and browser errors. The per-case JSON reports list
remaining broad water runs for human review rather than blindly prohibiting
possible ferries and bounded-detour exceptions. The regular single-file
Chicago check remains separate.

Visual sign-off requires reading all three atlas artifacts and investigating
any reported render failures or visibly implausible water runs. Passing
automated checks alone is not a substitute for that inspection. No campaign
or simulation mechanics are changed.

## M5B — Statistician's Office map readability

The Office retains its historical Minard-style plate and a common linear
traffic-width scale (with a small visibility floor). Width is capped at
6–13 CSS pixels according to plate size; the legend uses the same scale.
Names use measured Georgia text width with a conservative server-render
fallback, a paper-colored halo, and alternate placements that reserve both
marker and text bounds. Traffic rank and population break ties; hovering a
band gives its endpoints first choice of label placement. Unplaceable
labels are omitted rather than allowed to collide. The budget expands at
closer zoom. First zoom centers on the busiest legible station, avoiding
empty territory on sparse networks. Compact zoom/reset buttons, background dragging and keyboard
arrow panning preserve the underlying route geometries, band tooltips,
and click callbacks. The map remains a display of the existing books, not
a change to how traffic, costs, or losses are calculated.

The M5 atlas browser matrix now also checks rendered Office label and marker
bounds, width caps, compact/desktop layout, zoom/pan/reset, route geometry
preservation, and route opening where an exposed stroke is available.
Artifacts include compact, desktop, initial zoom, and panned Office views for each case.

## Stops on the drawn line

A line bends only through its route's own points (`Segment.via`) and the
villages the game stops it at (`Segment.stops`), never through villages it
merely passes. Each stop is put into the course where it adds the least
track. Stops are never dropped as too sharp a turn, and corner rounding
rounds either side of a stop rather than cutting past it.
`mapStops.test.ts` checks every map, and every line given the villages the
game would pick for it, for a stop drawn more than 6 map units off its line.
