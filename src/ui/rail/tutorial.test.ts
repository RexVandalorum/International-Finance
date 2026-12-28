import { describe, expect, it } from 'vitest';
import { LESSONS } from './Tutorial';

describe('beginner tutorial', () => {
  it('has short, distinct lessons with examples and exercises', () => {
    expect(LESSONS).toHaveLength(10);
    expect(new Set(LESSONS.map(l => l.title)).size).toBe(LESSONS.length);
    for (const lesson of LESSONS) {
      expect(lesson.minutes).toBeGreaterThanOrEqual(3);
      expect(lesson.minutes).toBeLessThanOrEqual(5);
      expect(lesson.steps.length).toBeGreaterThan(2);
      expect(lesson.tip).not.toBe('');
      expect(lesson.caption).not.toBe('');
    }
  });
  it('ships a screenshot for every lesson', () => {
    const images = import.meta.glob('./tutorial-images/*.webp');
    for (const lesson of LESSONS) expect(images).toHaveProperty(['./tutorial-images/' + lesson.image + '.webp']);
  });
});
