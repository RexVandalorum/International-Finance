"""Inject render counters into benchmark-only checkouts. Never ship this build."""
from pathlib import Path
import sys
root = Path(sys.argv[1])
for file, marker, counter, condition in [
    ('RailMap.tsx', '  // The map draws the country of the network it is given, whatever game is in hand.', 'mapRenders', 'fill &&'),
    ('RailApp.tsx', 'export function RailApp() {\n', 'appRenders', ''),
]:
    p = root / 'src/ui/rail' / file
    source = p.read_text()
    if source.count(marker) != 1:
        raise RuntimeError(f'Expected exactly one insertion point in {p}')
    probe = f'  const step4cProbe = (globalThis as typeof globalThis & {{ __step4cProbe?: {{active: boolean; mapRenders: number; appRenders: number}} }}).__step4cProbe;\n  if ({condition} step4cProbe?.active) step4cProbe.{counter}++;\n'
    source = source.replace(marker, marker + probe if file == 'RailApp.tsx' else probe + marker)
    p.write_text(source)
