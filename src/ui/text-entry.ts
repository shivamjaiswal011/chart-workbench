import type { Point } from '../drawing/geometry';
import { element } from './controls';

/** A text field opened at a point on the chart, for a note's words (drawings.md, rule 3). */
export interface TextEntry {
  element: HTMLElement;
  /** Opens the field at the point; `done` gets the trimmed text, or null when dropped. */
  ask: (at: Point, done: (text: string | null) => void) => void;
}

function entryInput(): HTMLInputElement {
  const input = element('input', 'cw-text-entry') as HTMLInputElement;
  input.type = 'text';
  input.setAttribute('aria-label', 'Note text');
  input.hidden = true;
  return input;
}

/** Enter keeps the words, Escape or leaving the field with none drops the note. */
function closeOnKeys(input: HTMLInputElement, close: (text: string | null) => void): void {
  input.addEventListener('keydown', (event) => {
    // The chart's own keys (Delete, undo) must not act while the reader types.
    event.stopPropagation();
    if (event.key === 'Enter') close(input.value);
    if (event.key === 'Escape') close(null);
  });
  input.addEventListener('blur', () => close(input.value));
}

export function createTextEntry(): TextEntry {
  const input = entryInput();
  let finish: (text: string | null) => void = () => {};
  const close = (text: string | null) => {
    if (input.hidden) return;
    input.hidden = true;
    finish(text?.trim() || null);
  };
  closeOnKeys(input, close);
  const ask = (at: Point, done: (text: string | null) => void) => {
    finish = done;
    Object.assign(input.style, { left: `${at.x}px`, top: `${at.y}px` });
    Object.assign(input, { value: '', hidden: false });
    // After the press that placed the note has finished: the browser moves focus to the chart
    // on that press, which would blur the field and drop the note before a key is typed.
    setTimeout(() => input.focus({ preventScroll: true }), 0);
  };
  return { element: input, ask };
}
