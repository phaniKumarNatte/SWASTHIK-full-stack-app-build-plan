import { expect, it } from 'vitest';
import { axisStep, fillDays } from './chart-data';

it('covers 30 Indian calendar days and fills the gaps with zero', () => {
  // 20:00 UTC is already the next day in India.
  const days = fillDays([{ date: '2026-12-29', count: 3 }], Date.parse('2026-12-28T20:00:00Z'));
  expect(days).toHaveLength(30);
  expect(days[0]).toEqual({ date: '2026-11-30', count: 0 });
  expect(days[29]).toEqual({ date: '2026-12-29', count: 3 });
});

it.each([
  [0, 1],
  [4, 1],
  [5, 2],
  [10, 5],
  [37, 10],
  [90, 25],
  [400, 100],
])('scales a maximum of %i in whole steps of %i', (max, step) => {
  expect(axisStep(max)).toBe(step);
});
