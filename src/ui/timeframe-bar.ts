import type { Timeframe } from '../host-contract';
import { button, element, setPressed } from './controls';

/** The timeframe buttons at the left of the top bar (docs/algorithms/timeframes.md, rule 1). */
export interface TimeframeBar {
  element: HTMLElement;
  showChosen: (timeframeId: string) => void;
}

function timeframeButton(
  timeframe: Timeframe,
  onPick: (timeframe: Timeframe) => void,
): HTMLButtonElement {
  const text = timeframe.shortLabel ?? timeframe.label;
  const created = button({ className: 'cw-button', label: timeframe.label, text }, () =>
    onPick(timeframe),
  );
  // A timeframe with no bars can't be shown; its button says so by being off.
  created.disabled = timeframe.bars.length === 0;
  return created;
}

/** One button per timeframe; with a single timeframe there is nothing to choose and no buttons. */
export function createTimeframeBar(
  timeframes: Timeframe[],
  onPick: (timeframe: Timeframe) => void,
): TimeframeBar {
  const bar = element('div', 'cw-timeframes');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Timeframe');
  bar.hidden = timeframes.length < 2;
  const buttons = new Map(
    timeframes.map((each) => [each.id, timeframeButton(each, onPick)] as const),
  );
  bar.append(...buttons.values());
  const showChosen = (timeframeId: string) =>
    buttons.forEach((each, id) => setPressed(each, id === timeframeId));
  return { element: bar, showChosen };
}
