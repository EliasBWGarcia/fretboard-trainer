// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { Fretboard } from '../src/Fretboard.jsx';

it('mounts a labelled six-string fretboard with all 78 positions and unmounts cleanly', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const errors = vi.spyOn(console, 'error');
  const warnings = vi.spyOn(console, 'warn');
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    act(() => root.render(<Fretboard />));
    const table = container.querySelector('[role="table"]');
    expect(table.getAttribute('aria-label')).toContain('standard tuning');
    const [header, ...rows] = table.querySelectorAll('[role="row"]');
    const frets = Array.from({ length: 13 }, (_, fret) => String(fret));
    expect(Array.from(header.children, cell => cell.textContent)).toEqual(['String', ...frets]);
    expect(rows.map(row => row.querySelector('[role="rowheader"]').textContent))
      .toEqual(['High E', 'B', 'G', 'D', 'A', 'Low E']);
    expect(table.querySelectorAll('[data-string][data-fret]')).toHaveLength(78);
    rows.forEach((row, index) => {
      const cells = Array.from(row.querySelectorAll('[role="cell"]'));
      expect(cells.map(cell => cell.dataset.fret)).toEqual(frets);
      expect(cells.every(cell => cell.dataset.string === String(index + 1))).toBe(true);
    });
  } finally {
    try {
      act(() => root.unmount());
      expect(container.childNodes).toHaveLength(0);
      expect(errors).not.toHaveBeenCalled();
      expect(warnings).not.toHaveBeenCalled();
    } finally {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    }
  }
});
