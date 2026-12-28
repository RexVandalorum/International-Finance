// Test-only preview. Nothing in the production entrypoint imports this file.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { RAIL_SCENARIOS, enterScenario } from '../../src/sim/rail/railGame';
import { buildNetwork } from '../../src/sim/rail/network';
import { type Bands } from '../../src/sim/rail/officeBands';
import { RailMap, drawnLines, lineKey, shoreLines } from '../../src/ui/rail/RailMap';
import { longestWaterRun } from '../../src/ui/rail/waterways';
import { FreightMap } from '../../src/ui/rail/officeMap';
import type { Selection } from '../../src/ui/rail/selection';
import { applyTheme, loadTheme } from '../../src/ui/theme';
import '../../src/ui/fonts.css';
import '../../src/ui/themes.css';
import '../../src/ui/styles.css';

const params = new URLSearchParams(location.search);
const scenario = RAIL_SCENARIOS.find(s => s.id === params.get('scenario')) ?? RAIL_SCENARIOS[0]!;
const stage = Number(params.get('stage') ?? 0);
enterScenario(scenario.id, stage);
applyTheme(loadTheme());
const network = buildNetwork(scenario);
const lines = drawnLines(network);
const roads = network.scenario.railroads.flatMap(r => r.segments.filter(s => network.cities.has(s.from) && network.cities.has(s.to)).map(s => ({ r, s })));
const degree = new Map<string, number>();
for (const { s } of roads) {
  for (const id of [s.from, s.to]) degree.set(id, (degree.get(id) ?? 0) + 1);
}
const hub = [...network.cities.values()].filter(c => !c.edge && !c.inset)
  .sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0) || b.population - a.population)[0];
const density = Object.fromEntries(lines.map((s, i) => [s.key, 500 + (i * 7919) % 120000]));
const bands: Bands = { unit: 'tons', bands: roads.map(({ r, s }, i) => ({ road: r.id, from: s.from, to: s.to,
  size: 500 + (i * 7919) % 120000, lost: i % 5 === 0 ? 100 : 0, top: [] })), towns: [...degree].sort((a, b) => b[1] - a[1]).map(([id, size]) => ({ id, size })), beyond: [], drawn: roads.length };
const shores = shoreLines();
const wet = lines.filter(s => !s.beyond).map(s => {
  const points = (s.d.match(/[ML]-?[0-9]+[.][0-9]+,-?[0-9]+[.][0-9]+/g) ?? []).map(p => p.slice(1).split(',').map(Number) as [number, number]);
  return { key: s.key, wet: Number(longestWaterRun(points, shores).toFixed(2)) };
}).filter(s => s.wet > 6.2).sort((a, b) => b.wet - a.wet);
const info = { scenario: scenario.id, name: scenario.region, stage, scenarios: RAIL_SCENARIOS.map(s => ({ id: s.id, name: s.region })),
  expectedKeys: [...new Set(roads.map(({ r, s }) => lineKey(r.id, s.from, s.to)))].sort(), wet,
  hub: hub ? hub.name + ', ' + hub.state : null };
Object.assign(window, { __m5: info });

function Preview() {
  const [mode, setMode] = useState<'control' | 'traffic' | 'compact' | 'office' | 'empty'>('control');
  const [selection, setSelection] = useState<Selection | null>(null);
  const [officeSelection, setOfficeSelection] = useState('');
  return <main style={{ margin: 0, padding: 0 }}>
    <div style={{ height: 38, display: 'flex', alignItems: 'center', gap: 6, padding: '0 8px' }}>
      {(['control', 'traffic', 'compact', 'office', 'empty'] as const).map(m => <button key={m} onClick={() => { setMode(m); setSelection(null); }}>{m}</button>)}
      <span data-office-selection={officeSelection} data-selection={selection?.kind === 'railroad' ? selection.id : ''}>{scenario.region}</span>
    </div>
    {mode === 'office' || mode === 'empty' ? <div className="review-plate" style={{ width: 'min(760px, 100%)', margin: 'auto' }}>
      <FreightMap network={network} name="Synthetic review traffic" open={band => setOfficeSelection(band.road + "|" + band.from + "|" + band.to)} bands={mode === 'empty' ? { ...bands, bands: [], towns: [], beyond: [], drawn: 0 } : bands} />
    </div> : <div className="map-stage" style={mode === 'compact' ? { width: 'min(390px, 100%)', margin: 'auto' } : { width: '100%', height: 'calc(100vh - 40px)' }}>
      <RailMap key={mode === 'compact' ? 'compact' : 'full'} network={network} fill={mode !== 'compact'} selection={selection}
        route={null} onSelect={setSelection} mode={mode === 'traffic' ? 'traffic' : 'control'} density={density} />
    </div>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview />);
