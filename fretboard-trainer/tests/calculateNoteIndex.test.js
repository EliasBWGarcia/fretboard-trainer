import { describe, expect, it } from 'vitest';
import { calculateNoteIndex } from '../src/calculateNoteIndex.js';

// Each row is a chromatic note chart from the open string to its octave (C = 0).
const fretboard = [
  [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4], // high E
  [11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], // B
  [7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7], // G
  [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2], // D
  [9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9], // A
  [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4], // low E
];

describe('calculateNoteIndex', () => {
  fretboard.forEach((notes, index) => {
    const stringNumber = index + 1;
    notes.forEach((expected, fret) => {
      it(`returns ${expected} on string ${stringNumber} at fret ${fret}`, () => {
        expect(calculateNoteIndex(stringNumber, fret)).toBe(expected);
      });
    });
  });

  it('plays A at the fifth fret of the low E string', () => {
    expect(calculateNoteIndex(6, 5)).toBe(9);
  });

  it.each([0, 7, 2.5, '2', null, undefined, NaN, Infinity])(
    'rejects invalid string number %s', (value) => {
      expect(() => calculateNoteIndex(value, 0)).toThrow(RangeError);
    },
  );

  it.each([-1, 13, 1.5, '0', null, undefined, NaN, Infinity])(
    'rejects invalid fret %s', (value) => {
      expect(() => calculateNoteIndex(1, value)).toThrow(RangeError);
    },
  );
});
