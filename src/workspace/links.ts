import type { LinkedView } from '../engine/view-edges';
import type { Links } from '../host-contract';

/** Neither linked: the grid's charts are independent unless the host or the reader says otherwise. */
export const UNLINKED: Links = { timeframe: false, zoom: false };

/** A grid cell as linking sees it. */
export interface LinkedCell {
  showTimeframe: (timeframeId: string) => void;
  linkedView: () => LinkedView | null;
  follow: (view: LinkedView) => void;
}

/** Every other cell switches to the timeframe (securities-grid-and-layouts.md, rule 19). */
export function spreadTimeframe(cells: LinkedCell[], from: number, timeframeId: string): void {
  cells.forEach((cell, index) => {
    if (index !== from) cell.showTimeframe(timeframeId);
  });
}

/** Every other cell takes this cell's view (rule 20). */
export function spreadView(cells: LinkedCell[], from: number): void {
  const view = cells[from]?.linkedView();
  if (!view) return;
  cells.forEach((cell, index) => {
    if (index !== from) cell.follow(view);
  });
}

/** A cell drawn afresh: the active cell gives its view, any other takes the active one's (rule 22). */
export function alignFitted(cells: LinkedCell[], fitted: number, active: number): void {
  if (fitted === active) {
    spreadView(cells, active);
    return;
  }
  const view = cells[active]?.linkedView();
  if (view) cells[fitted]?.follow(view);
}
