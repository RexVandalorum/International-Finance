"""Gate matched long-run results and browser measurements; no timing in state."""
import json
import math
import sys
from pathlib import Path

MIB = 1024 * 1024
budget = json.loads(Path(__file__).with_name('budgets.json').read_text())
def read(p):
    return json.loads(Path(p).read_text())
def write(p, data):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, indent=2) + '\n')
    print(json.dumps(data, indent=2))
def require(ok, msg):
    if not ok:
        raise AssertionError(msg)
def numeric(x):
    return isinstance(x, (int, float)) and math.isfinite(x) and x >= 0

def metrics(r):
    require(r['gc'], 'forced GC instrumentation required')
    return dict(tickP95Ms=r['tick']['p95'], closeP95Ms=r['close']['p95'],
                saveP95Ms=r['save']['p95'],
                peakRetainedHeapMiB=max(m['heapUsed'] for m in r['memory'])/MIB,
                peakArrayBuffersMiB=max(m['arrayBuffers'] for m in r['memory'])/MIB)

def soak(directory):
    directory = Path(directory)
    ref, cand, continuous = [read(directory / (x+'.json')) for x in ('reference','candidate','continuous')]
    require(ref['mode']==cand['mode']=='reload' and continuous['mode']=='continuous','wrong replay modes')
    for r in (ref,cand,continuous):
        require((ref['workload'],ref['seed'],ref['scenario'],ref['months'],ref['node'],ref['platform'],ref['arch']) ==
                (r['workload'],r['seed'],r['scenario'],r['months'],r['node'],r['platform'],r['arch']), 'unmatched workload or runner')
        require(len(r['checkpoints'])==r['months'] and r['days']==r['tick']['count']+r['close']['count'] and r['close']['count']==r['months'], 'incomplete campaign')
        require(all(c['month']==i+1 for i,c in enumerate(r['checkpoints'])), 'missing checkpoint')
        require(r['days']==r['checkpoints'][-1]['days'], 'missing observed days')
        require(r['reloads']==(r['save']['count'] if r['mode']=='reload' else 0),'reload count')
        require(r['save']['count']>=r['months'],'missing save validations')
    require(ref['checkpoints']==cand['checkpoints']==continuous['checkpoints'],'full saved state diverged across matched months')
    require(ref['orders']==cand['orders']==continuous['orders'],'accepted/refused trade sequence diverged')
    require(ref['queuedOrders']==cand['queuedOrders']==continuous['queuedOrders'],'queued-order count changed')
    require(ref['maxSaveBytes']==cand['maxSaveBytes']==continuous['maxSaveBytes'],'save size diverged')
    # The pristine Step 4C reference is intentionally never made to pass a
    # failed save. Its last *validated* prefix must match exactly. The only
    # tolerated pristine failure is the reproduced share-basis validator bug.
    raw_path=directory/'pristine.json'
    raw_failure=directory/'pristine.json.failure.json'
    require(raw_path.exists()!=raw_failure.exists(),'expected one pristine result')
    raw=read(raw_path if raw_path.exists() else raw_failure)
    prefix=raw['checkpoints']
    require(len(prefix)>0 and prefix==cand['checkpoints'][:len(prefix)],'pristine validated prefix diverged')
    if raw_failure.exists():
        require('SaveError: Damaged saved game: invalid or missing state.shareBasis.' in raw['error'] and raw['error'].endswith('.shares.'),
                'unexpected pristine baseline failure: '+raw['error'])
    if cand['workload'] in ('trunk-five-years','gateway'):
        require(raw_failure.exists(),'expected original defect did not reproduce')
    if raw_path.exists():
        require(len(prefix)==cand['months'],'incomplete pristine reference')
    a,b=metrics(ref),metrics(cand)
    checks=[]
    def check(name,value,limit):
        require(numeric(value) and numeric(limit),'invalid metric '+name)
        checks.append(dict(metric=name,value=round(value,4),limit=round(limit,4),pass_=value<=limit))
    for name,config in budget['relative'].items():
        check(name,b[name],max(a[name]*config['factor'],a[name]+config['allowance']))
    check('saveChars',cand['maxSaveChars'],budget['absolute']['saveChars'])
    check('retainedHeapAbsoluteMiB',b['peakRetainedHeapMiB'],budget['absolute']['peakRetainedHeapMiB'])
    check('flowPlans',max(m['flowPlans'] for m in cand['memory']),budget['absolute']['flowPlans'])
    check('routeTrees',max(m['routeTrees'] for m in cand['memory']),budget['absolute']['routeTrees'])
    report=dict(workload=cand['workload'],scenario=cand['scenario'],seed=cand['seed'],months=cand['months'],days=cand['days'],reloads=cand['reloads'],queuedOrders=cand['queuedOrders'],
                exactMonthMatches=len(cand['checkpoints']),pristinePrefixMatches=len(prefix),
                pristineFailure=raw.get('error'),pristineFailureDate=raw.get('date') if raw_failure.exists() else None,
                reference=a,candidate=b,checks=checks,maxSaveBytes=cand['maxSaveBytes'],maxSaveChars=cand['maxSaveChars'],
                saveWarning=cand['maxSaveChars']>budget['absolute']['saveCharsWarning'],
                lastCheckpoint=cand['checkpoints'][-1],passed=all(c['pass_'] for c in checks))
    write(directory/'comparison.json',report)
    return report['passed']

def browser(metrics_path, out):
    p=read(metrics_path)['performance']
    observed=dict(ordinaryDayP95Ms=p['ordinaryRenderedDayIntervalMs']['p95'],
                  clockCallbackP95Ms=p['clockCallbackSyncMs']['p95'],
                  workerRoundTripMaxMs=max(p['workerRoundTripMs']),
                  autosaveP95Ms=p['autosaveWriteMs']['p95'],
                  largestAutosaveUtf8Bytes=p['largestAutosaveUtf8Bytes'])
    require(p['calendarDays']==59 and len(p['workerRoundTripMs'])==2, 'incomplete browser workload')
    require(p['autosaveWrites']==59, 'autosave sequence incomplete')
    checks=[]
    for k,limit in budget['browser'].items():
        v=observed[k]
        require(numeric(v),'invalid browser metric '+k)
        checks.append(dict(metric=k,value=v,limit=limit,pass_=v<=limit))
    passed=all(c['pass_'] for c in checks)
    write(out,dict(checks=checks,passed=passed))
    return passed

if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='soak':
        ok=soak(sys.argv[2])
    elif mode=='browser':
        ok=browser(sys.argv[2],sys.argv[3])
    else:
        raise ValueError('unknown mode')
    sys.exit(0 if ok else 1)
