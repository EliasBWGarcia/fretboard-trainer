// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TrainingExercise } from '../src/TrainingExercise.jsx';

let container;
let root;
let errors;
let warnings;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  errors = vi.spyOn(console, 'error');
  warnings = vi.spyOn(console, 'warn');
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  act(() => root.render(<TrainingExercise />));
});

afterEach(() => {
  try {
    act(() => root.unmount());
    expect(errors).not.toHaveBeenCalled();
    expect(warnings).not.toHaveBeenCalled();
  } finally {
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

function positions() {
  return [...container.querySelectorAll('.fretboard button')];
}

function expectSelection(button, selected) {
  expect(button.getAttribute('aria-pressed')).toBe(String(selected));
  const marker = button.querySelector('.selection-marker');
  if (selected) {
    expect(marker?.getAttribute('aria-hidden')).toBe('true');
  } else {
    expect(marker).toBeNull();
  }
}

it('exposes 78 labelled native buttons in string-major tab order', () => {
  const expectedLabels = ['High E', 'B', 'G', 'D', 'A', 'Low E'].flatMap(string =>
    Array.from({ length: 13 }, (_, fret) => `${string} string, fret ${fret}`)
  );
  const buttons = positions();
  expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual(expectedLabels);
  for (const button of buttons) {
    expect(button.type).toBe('button');
    expect(button.tabIndex).toBe(0);
    button.focus();
    expect(document.activeElement).toBe(button);
    expectSelection(button, false);
  }
});

it('toggles every position independently and shows a marker only while selected', () => {
  const buttons = positions();
  for (const button of buttons) {
    act(() => button.click());
    expectSelection(button, true);
  }
  expect(container.querySelectorAll('.fretboard [aria-pressed="true"]')).toHaveLength(78);

  buttons.forEach((button, index) => {
    act(() => button.click());
    expectSelection(button, false);
    expect(container.querySelectorAll('.fretboard [aria-pressed="true"]'))
      .toHaveLength(77 - index);
  });
});

it('applies rapid toggles even when React batches the clicks', () => {
  const [button] = positions();
  act(() => {
    for (let click = 0; click < 11; click++) button.click();
  });
  expectSelection(button, true);
  act(() => {
    for (let click = 0; click < 11; click++) button.click();
  });
  expectSelection(button, false);
});

it('clears selections on a different target and on reset even when C is already active', () => {
  const [c, cSharp] = container.querySelectorAll('.note-grid button');
  const reset = container.querySelector('.exercise-controls > button');
  const selectPositions = () => {
    const buttons = positions();
    act(() => {
      buttons[0].click();
      buttons[77].click();
    });
  };
  const expectCleared = () => positions().forEach(button => expectSelection(button, false));

  selectPositions();
  act(() => c.click());
  expectSelection(positions()[0], true);
  expectSelection(positions()[77], true);
  act(() => cSharp.click());
  expectCleared();

  selectPositions();
  act(() => reset.click());
  expect(c.getAttribute('aria-pressed')).toBe('true');
  expectCleared();

  selectPositions();
  act(() => reset.click());
  expectCleared();
});
