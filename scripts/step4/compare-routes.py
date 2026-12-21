"""Exact routes and queries on matched fresh processes; timings/GC are diagnostic."""
import json, statistics, sys
from pathlib import Path
root = Path(sys.argv[1]); output = Path(sys.argv[2])
fields = ['scenario','cities','roads','flows','pairs','routeHash','queryHash','queries']
rows = {}
for baseline in sorted(root.glob('baseline-*.json')):
    name = baseline.name.removeprefix('baseline-')
    a = json.loads(baseline.read_text())['results'][0]
    b = json.loads((root / ('candidate-' + name)).read_text())['results'][0]
    assert all(a[k] == b[k] for k in fields), f'Route/flow divergence: {name}'
    assert b['ambientAfterPlanning']['trees']==0, f'Planner retained transient trees: {name}'
    assert b['ambientAfterQueries']['trees']<=32, f'Ambient cache exceeded limit: {name}'
    rows.setdefault(a['scenario'], []).append((a,b))
assert len(rows)==7, f'Expected all 7 historical maps, got {list(rows)}'
assert len(list(root.glob('candidate-*.json')))==sum(map(len,rows.values()))
metrics=['elapsedMs','retainedHeapBytes','retainedArrayBytes','queryMs','warmQueryMs']
result=[]
for scenario,pairs in rows.items():
    def summarize(i): return {k:round(statistics.median(p[i][k] for p in pairs),3) for k in metrics}
    result.append({'scenario':scenario,'pairs':len(pairs),'flows':pairs[0][0]['flows'],'routeBookPairs':pairs[0][0]['pairs'],'before':summarize(0),'after':summarize(1),'ambientAfterPlanning':pairs[0][1]['ambientAfterPlanning'],'ambientAfterQueries':pairs[0][1]['ambientAfterQueries']})
report={'exactRouteBookAndFlowMatches':sum(map(len,rows.values())), 'exactQueryBatchMatches':sum(map(len,rows.values())), 'workloads':result,'note':'Heap and ArrayBuffer deltas after two forced GCs with network and plan held live; process noise may make tiny deltas negative. First mixed query batch is warm on baseline but cold on candidate; later eight-origin working set is warm on both. Neither timings nor memory deltas are hard CI thresholds.'}
output.write_text(json.dumps(report,indent=2)+'\n'); print(json.dumps(report,indent=2))
