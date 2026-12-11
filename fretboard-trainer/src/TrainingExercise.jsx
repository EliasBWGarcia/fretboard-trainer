import React, { useState } from 'react';
import { Fretboard } from './Fretboard.jsx';

const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const defaultNoteIndex = 0;

export function TrainingExercise() {
  const [targetNoteIndex, setTargetNoteIndex] = useState(defaultNoteIndex);
  const [resetCount, setResetCount] = useState(0);

  function resetExercise() {
    setTargetNoteIndex(defaultNoteIndex);
    setResetCount(count => count + 1);
  }

  return (
    <main>
      <h1>Guitar fretboard</h1>
      <section className="exercise-controls" aria-labelledby="target-note-heading">
        <h2 id="target-note-heading">Target note</h2>
        <div className="note-grid" role="group" aria-labelledby="target-note-heading">
          {noteNames.map((note, index) => (
            <button
              key={note}
              type="button"
              aria-label={note.replace('#', ' sharp')}
              aria-pressed={targetNoteIndex === index}
              onClick={() => setTargetNoteIndex(index)}
            >
              {note}
            </button>
          ))}
        </div>
        <button type="button" onClick={resetExercise}>
          Reset exercise
        </button>
      </section>
      <Fretboard key={`${targetNoteIndex}:${resetCount}`} targetNoteIndex={targetNoteIndex} />
    </main>
  );
}
