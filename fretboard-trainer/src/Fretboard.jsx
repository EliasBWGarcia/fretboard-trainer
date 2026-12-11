import React from 'react';
import './Fretboard.css';

const strings = ['High E', 'B', 'G', 'D', 'A', 'Low E'];
const frets = Array.from({ length: 13 }, (_, fret) => fret);

export function Fretboard({ targetNoteIndex } = {}) {
  return (
    <div
      className="fretboard"
      role="table"
      aria-label="Guitar fretboard in standard tuning"
      data-target-note-index={targetNoteIndex}
    >
      <div className="fretboard-row fretboard-heading" role="row">
        <span role="columnheader">String</span>
        {frets.map(fret => (
          <span key={fret} role="columnheader" aria-label={`Fret ${fret}`}>{fret}</span>
        ))}
      </div>
      {strings.map((name, index) => (
        <div className="fretboard-row" role="row" key={name}>
          <span className="tuning" role="rowheader">{name}</span>
          {frets.map(fret => (
            <span
              key={fret}
              className="position"
              role="cell"
              aria-label={`String ${index + 1}, ${name}, fret ${fret}`}
              data-string={index + 1}
              data-fret={fret}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
