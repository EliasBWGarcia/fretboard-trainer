// Standard tuning, ordered from string 1 (high E) to string 6 (low E).
const openStringNotes = [4, 11, 7, 2, 9, 4];

export function calculateNoteIndex(stringNumber, fret) {
  if (!Number.isInteger(stringNumber) || stringNumber < 1 || stringNumber > 6) {
    throw new RangeError('String number must be an integer from 1 to 6');
  }
  if (!Number.isInteger(fret) || fret < 0 || fret > 12) {
    throw new RangeError('Fret must be an integer from 0 to 12');
  }
  return (openStringNotes[stringNumber - 1] + fret) % 12;
}
