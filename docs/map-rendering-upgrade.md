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

## Next phases
- M2: consistent lane order and offset continuity across shared corridors.
- M3: draw clean hub approaches and continuous station connections, preserving
  individual railroad identity and independent selection.
- M4: shore routing and curve refinement, checked against land/water.
- M5: visual review across campaign maps, including small layouts and overlays.
