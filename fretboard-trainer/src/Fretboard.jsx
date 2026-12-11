import React, { useState } from 'react';
import './Fretboard.css';

const strings = ['High E', 'B', 'G', 'D', 'A', 'Low E'];
const frets = Array.from({ length: 13 }, (_, fret) => fret);

export function Fretboard({ targetNoteIndex } = {}) {
  const [selectedPositions, setSelectedPositions] = useState(() => new Set());

  function togglePosition(position) {
    setSelectedPositions(previous => {
      const next = new Set(previous);
      if (next.has(position)) {
        next.delete(position);
      } else {
        next.add(position);
      }
      return next;
    });
  }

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
          {frets.map(fret => {
            const position = index * frets.length + fret;
            const selected = selectedPositions.has(position);
            return (
              <span
                key={fret}
                className="position"
                role="cell"
                data-string={index + 1}
                data-fret={fret}
              >
                <button
                  type="button"
                  aria-label={`${name} string, fret ${fret}`}
                  aria-pressed={selected}
                  onClick={() => togglePosition(position)}
                >
                  {selected && <span className="selection-marker" aria-hidden="true" />}
                </button>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
