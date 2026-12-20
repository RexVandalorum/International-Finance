import { describe, it, expect } from 'vitest';
import { PauseGate, SPEEDS, orderedReasons } from './pauseGate';

describe('one clock pause policy', () => {
  it('keeps the original four speeds and starts paused', () => {
    expect(SPEEDS).toEqual([0.5, 1, 2, 4]);
    const gate = new PauseGate();
    expect(gate.canTick).toBe(false);
    for (const speed of SPEEDS) {
      gate.play(speed);
      expect(gate.canTick).toBe(true);
      expect(gate.speed).toBe(speed);
      gate.pause();
      expect(gate.canTick).toBe(false);
    }
  });
  it('prioritizes decisions and cannot bypass a hard stop with any speed', () => {
    const gate = new PauseGate();
    gate.play(4);
    gate.sync(['wages', 'meeting', 'picture', 'banker', 'report-window', 'picture']);
    expect(gate.reasons).toEqual(['banker', 'report-window', 'picture', 'meeting', 'wages']);
    expect(gate.resumeSpeed).toBe(4);
    for (const speed of SPEEDS) {
      expect(gate.play(speed)).toBeUndefined();
      expect(gate.canTick).toBe(false);
    }
  });
  it('does not unpause until all overlapping reasons are acknowledged', () => {
    const gate = new PauseGate();
    gate.play(2);
    gate.sync(['report', 'picture', 'agent', 'gazette']);
    expect(gate.play(2)).toBe('report');
    gate.sync(['picture', 'agent', 'gazette']);
    expect(gate.speed).toBe(0);
    expect(gate.resumeSpeed).toBe(2);
    gate.resumeAfter(gate.resumeSpeed);
    gate.sync(['agent', 'gazette']);
    expect(gate.canTick).toBe(false);
    gate.resumeAfter(gate.resumeSpeed);
    gate.sync(['gazette']);
    expect(gate.canTick).toBe(false);
    expect(gate.play(4)).toBe('gazette');
    gate.sync([]);
    expect(gate.speed).toBe(4);
    expect(gate.canTick).toBe(true);
  });
  it('keeps the clock paused when a mandatory decision is settled without resume', () => {
    const gate = new PauseGate();
    gate.play(4);
    gate.sync(['meeting']);
    gate.sync([]);
    expect(gate.canTick).toBe(false);
    expect(gate.resumeSpeed).toBe(0);
    expect(gate.lastSpeed).toBe(4);
  });
  it('honors explicit stay-paused even with another queued notice', () => {
    const gate = new PauseGate();
    gate.play(0.5);
    gate.sync(['picture', 'agent']);
    gate.pause();
    gate.sync(['agent']);
    expect(gate.resumeSpeed).toBe(0);
    gate.sync([]);
    expect(gate.canTick).toBe(false);
  });
  it('automatically returns from a share cover only if it alone stopped the clock', () => {
    const gate = new PauseGate();
    gate.play(2);
    gate.sync(['share-cover']);
    expect(gate.canTick).toBe(false);
    gate.sync([]);
    expect(gate.speed).toBe(2);
    gate.sync(['share-cover']);
    gate.sync(['share-cover', 'agent']);
    gate.resumeAfter(2);
    gate.sync(['share-cover']);
    gate.sync([]);
    expect(gate.canTick).toBe(false);
    gate.play(2);
    gate.sync(['share-cover']);
    gate.pause();
    gate.sync([]);
    expect(gate.canTick).toBe(false);
  });
  it('resets all playback intent on replacement and deduplicates reasons', () => {
    const gate = new PauseGate();
    gate.play(4);
    gate.sync(['picture']);
    gate.resumeAfter(4);
    gate.reset();
    gate.sync([]);
    expect(gate.canTick).toBe(false);
    expect(gate.lastSpeed).toBe(1);
    expect(gate.resumeSpeed).toBe(0);
    expect(orderedReasons(['gazette', 'setup', 'gazette'])).toEqual(['setup', 'gazette']);
  });
});
