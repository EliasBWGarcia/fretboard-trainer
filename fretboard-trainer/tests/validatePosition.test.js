import { expect, it } from 'vitest';
import { validatePosition } from '../src/validatePosition.js';

it.each([
  [1, 5], [2, 10], [3, 2], [4, 7], [5, 0], [5, 12], [6, 5],
])('matches A on string %i at fret %i', (string, fret) => {
  expect(validatePosition(string, fret, 9)).toBe(true);
});

it.each([[0, 5], [7, 5], [1, -1], [1, 13], [1.5, 5], [1, 5.5], ['1', 5]])(
  'returns false for invalid position (%s, %s)',
  (string, fret) => {
    expect(validatePosition(string, fret, 9)).toBe(false);
  }
);

it('compares note indices strictly and validates repeated calls independently', () => {
  expect(validatePosition(1, 0, 4)).toBe(true);
  expect(validatePosition(1, 0, 9)).toBe(false);
  expect(validatePosition(1, 12, 4)).toBe(true);
  expect(validatePosition(1, 12, 16)).toBe(false);
  expect(validatePosition(1, 12, '4')).toBe(false);
  expect(validatePosition(1, 0, 4)).toBe(true);
});
