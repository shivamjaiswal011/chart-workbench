import { element } from './controls';

const GAP = 4;

/** A list that opens in the browser's top layer: light dismissal and Escape come with it. */
export function createPopover(label: string, children: HTMLElement[]): HTMLElement {
  const list = element('div', 'cw-menu');
  list.setAttribute('popover', 'auto');
  list.setAttribute('aria-label', label);
  list.append(...children);
  // The chart's own keys (Escape, Delete, undo) must not act while the reader is in the list.
  list.addEventListener('keydown', (event) => event.stopPropagation());
  return list;
}

/** Places an open list under its button, kept inside the window: the top layer has no anchor of its own. */
export function placeUnder(list: HTMLElement, opener: HTMLElement): void {
  const box = opener.getBoundingClientRect();
  const furthestLeft = window.innerWidth - list.offsetWidth - GAP;
  list.style.left = `${Math.max(GAP, Math.min(box.left, furthestLeft))}px`;
  list.style.top = `${box.bottom + GAP}px`;
}

/** Makes the button open the list, placing it under the button each time it opens. */
export function openFrom(opener: HTMLButtonElement, list: HTMLElement): void {
  opener.popoverTargetElement = list;
  list.addEventListener('toggle', () => {
    if (list.matches(':popover-open')) placeUnder(list, opener);
  });
}
