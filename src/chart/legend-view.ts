import type { ColourOf } from '../theme';
import { button, element } from '../ui/controls';
import type { LegendEntry } from './chart-view';
import type { LegendPart } from './legend-model';

/** What a legend row's buttons ask for. */
export interface LegendActions {
  toggleHidden: (indicatorId: string) => void;
  remove: (indicatorId: string) => void;
}

/** What legends are drawn with: the colours for their dots and where their buttons lead. */
export interface LegendLook {
  colourOf: ColourOf;
  actions: LegendActions;
}

const WEIGHT_CLASS = { value: 'cw-legend-value', label: '', muted: 'cw-legend-muted' } as const;

function partElements(part: LegendPart, colourOf: ColourOf): HTMLElement[] {
  const text = element('span', `cw-legend-text ${WEIGHT_CLASS[part.weight]}`.trim());
  // textContent, never innerHTML: the words are the host's and may hold anything.
  text.textContent = part.text;
  if (!part.dotColour) return [text];
  const dot = element('span', 'cw-dot');
  dot.style.background = colourOf(part.dotColour);
  return [dot, text];
}

/** Hide or show (where there is something to hide), then remove (indicators.md, rule 8). */
function rowButtons(
  entry: LegendEntry,
  indicatorId: string,
  actions: LegendActions,
): HTMLElement[] {
  const remove = button({ className: 'cw-legend-button', label: 'Remove', icon: 'close' }, () =>
    actions.remove(indicatorId),
  );
  if (entry.state === 'unavailable') return [remove];
  const isHidden = entry.state === 'hidden';
  const eye = {
    className: 'cw-legend-button',
    label: isHidden ? 'Show' : 'Hide',
    icon: isHidden ? 'hidden' : 'hide',
  };
  return [button(eye, () => actions.toggleHidden(indicatorId)), remove];
}

function rowElement(entry: LegendEntry, look: LegendLook): HTMLElement {
  const row = element('div', 'cw-legend-row');
  // A row cut short by its pane can still be read in full, after the indicator's description.
  const text = entry.row.map((part) => part.text).join(' ');
  row.title = entry.description ? `${entry.description}\n${text}` : text;
  row.append(...entry.row.flatMap((part) => partElements(part, look.colourOf)));
  if (entry.indicatorId) row.append(...rowButtons(entry, entry.indicatorId, look.actions));
  return row;
}

/** One pane's legend: an element laid over the pane's top left, redrawn on every hover. */
export interface LegendView {
  element: HTMLElement;
  render: (entries: LegendEntry[]) => void;
}

export function createLegendView(look: LegendLook): LegendView {
  const legend = element('div', 'cw-legend');
  const render = (entries: LegendEntry[]) => {
    legend.replaceChildren(...entries.map((entry) => rowElement(entry, look)));
  };
  return { element: legend, render };
}
