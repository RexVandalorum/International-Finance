import { useState } from 'react';
import { App } from './App';
import { RailApp } from './rail/RailApp';

type Scenario = 'trunk-lines' | 'london';
const KEY = 'international-finance:scenario';

function load(): Scenario {
  try {
    return localStorage.getItem(KEY) === 'london' ? 'london' : 'trunk-lines';
  } catch {
    return 'trunk-lines';
  }
}

/** Picks between the railroad empire (in progress) and the London trading prototype. */
export function Root() {
  const [scenario, setScenario] = useState<Scenario>(load);
  const choose = (s: Scenario) => {
    setScenario(s);
    try {
      localStorage.setItem(KEY, s);
    } catch {
      // Storage can be unavailable; the choice just won't be remembered.
    }
  };
  return (
    <div className={`root ${scenario}`}>
      <nav className="scenario-bar" aria-label="Scenario">
        <span className="label">Scenario</span>
        <div className="segmented">
          <button className={scenario === 'trunk-lines' ? 'active' : ''} onClick={() => choose('trunk-lines')}>The Trunk Line Wars, 1865</button>
          <button className={scenario === 'london' ? 'active' : ''} onClick={() => choose('london')}>Railway Mania, London 1844</button>
        </div>
      </nav>
      {scenario === 'trunk-lines' ? <RailApp /> : <App />}
    </div>
  );
}
