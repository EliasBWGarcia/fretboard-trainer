// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TrainingExercise } from '../src/TrainingExercise.jsx';

let container;
let root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  act(() => root.render(<TrainingExercise />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function expectTarget(index) {
  const buttons = [...container.querySelectorAll('.note-grid button')];
  expect(buttons.map(button => button.getAttribute('aria-pressed')))
    .toEqual(buttons.map((_, noteIndex) => String(noteIndex === index)));
  expect(container.querySelector('[role="table"]').dataset.targetNoteIndex)
    .toBe(String(index));
}

it('renders twelve labelled, focusable note buttons above the fretboard and defaults to C', () => {
  const group = container.querySelector('[role="group"]');
  const buttons = [...group.querySelectorAll('button')];
  expect(container.querySelector('#' + group.getAttribute('aria-labelledby')).textContent)
    .toBe('Target note');
  expect(group.compareDocumentPosition(container.querySelector('[role="table"]'))
    & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(buttons.map(button => button.textContent))
    .toEqual(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']);
  expect(buttons.map(button => button.getAttribute('aria-label')))
    .toEqual(['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B']);
  for (const button of buttons) {
    expect(button.tabIndex).toBe(0);
    button.focus();
    expect(document.activeElement).toBe(button);
  }
  expectTarget(0);
});

it('updates the fretboard target, handles repeated selection, and resets to C', () => {
  const errors = vi.spyOn(console, 'error');
  const warnings = vi.spyOn(console, 'warn');
  const buttons = container.querySelectorAll('.note-grid button');
  for (const index of [1, 11, 11, 0, 6]) {
    act(() => buttons[index].click());
    expectTarget(index);
  }
  const reset = container.querySelector('.exercise-controls > button');
  expect(reset.textContent).toBe('Reset exercise');
  act(() => reset.click());
  expectTarget(0);
  act(() => buttons[9].click());
  expectTarget(9);
  expect(errors).not.toHaveBeenCalled();
  expect(warnings).not.toHaveBeenCalled();
});
