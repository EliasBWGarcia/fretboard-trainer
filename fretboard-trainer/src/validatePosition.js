import { calculateNoteIndex } from './calculateNoteIndex.js';

export function validatePosition(stringNumber, fretNumber, targetNoteIndex) {
  try {
    return calculateNoteIndex(stringNumber, fretNumber) === targetNoteIndex;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}
