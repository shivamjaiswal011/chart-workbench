import type { LegendPart, LegendRow } from './legend-model';
import type { ColourOf } from '../theme';

const WEIGHT_CLASS = { value: 'cw-legend-value', label: '', muted: 'cw-legend-muted' } as const;

function partElements(part: LegendPart, colourOf: ColourOf): HTMLElement[] {
  const text = document.createElement('span');
  text.className = `cw-legend-text ${WEIGHT_CLASS[part.weight]}`.trim();
  // textContent, never innerHTML: the words are the host's and may hold anything.
  text.textContent = part.text;
  if (!part.dotColour) return [text];
  const dot = document.createElement('span');
  dot.className = 'cw-dot';
  dot.style.background = colourOf(part.dotColour);
  return [dot, text];
}

function rowElement(row: LegendRow, colourOf: ColourOf): HTMLElement {
  const element = document.createElement('div');
  element.className = 'cw-legend-row';
  element.title = row.map((part) => part.text).join(' ');
  element.append(...row.flatMap((part) => partElements(part, colourOf)));
  return element;
}

/** One pane's legend: an element laid over the pane's top left, redrawn on every hover. */
export interface LegendView {
  element: HTMLElement;
  render: (rows: LegendRow[]) => void;
}

export function createLegendView(colourOf: ColourOf): LegendView {
  const element = document.createElement('div');
  element.className = 'cw-legend';
  const render = (rows: LegendRow[]) => {
    element.replaceChildren(...rows.map((row) => rowElement(row, colourOf)));
  };
  return { element, render };
}
