"""Compare same-runner profiles without mistaking noisy timings for hard CI thresholds."""
import json, statistics, sys
from pathlib import Path
output=Path(sys.argv[1])
before_paths=[Path(x) for x in sys.argv[2].split(',')]
after_paths=[Path(x) for x in sys.argv[3].split(',')]
def read(paths):
    result=[]
    for path in paths:
        result.extend(json.loads(path.read_text())['results'])
    return result
before,after=read(before_paths),read(after_paths)
assert len(before)==len(after)>0
hashes=0
for a,b in zip(before,after):
    assert (a['scenario'],a['seed'],a['repeat'])==(b['scenario'],b['seed'],b['repeat']), (a['scenario'],b['scenario'])
    assert len(a['stateHashes'])==len(b['stateHashes'])>0
    assert a['stateHashes']==b['stateHashes'], f"State diverged: {a['scenario']} seed {a['seed']}"
    hashes+=len(a['stateHashes'])
def median(rows,fn): return round(statistics.median(fn(r) for r in rows),3)
workloads=[]
for scenario in dict.fromkeys(r['scenario'] for r in before):
    a=[r for r in before if r['scenario']==scenario]
    b=[r for r in after if r['scenario']==scenario]
    def summary(rows):
        return {
          'samples':len(rows),
          'dailyP95MsMedian':median(rows,lambda r:r['tick']['p95']),
          'closeP50MsMedian':median(rows,lambda r:r['close']['p50']),
          'closeP95MsMedian':median(rows,lambda r:r['close']['p95']),
          'closeTotalMsMedian':median(rows,lambda r:r['close']['total']),
          'operateTotalMsMedian':median(rows,lambda r:r['stages']['operate']['total']),
          'peakSampledHeapBytesMedian':median(rows,lambda r:r['heap']['peak']),
          'saveBytesMax':max(r['maxSaveBytes'] for r in rows),
        }
    workloads.append({'scenario':scenario,'before':summary(a),'after':summary(b)})
report={'matchingMonthEndStateHashes':hashes,'workloads':workloads,'note':'Timings are diagnostic; noisy host CPU, GC, cold startup and OS scheduling may dominate.'}
output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
