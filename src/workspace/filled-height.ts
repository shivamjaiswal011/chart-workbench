import type { Grid } from './workspace-state';

const ROWS: Record<Grid, number> = { one: 1, 'side-by-side': 1, stacked: 2, four: 2 };
/** How far a row may shrink below its charts' own heights, so a stacked price pane stays readable. */
export const SHRINK_LIMIT = 120;

/**
 * What each row takes beyond its charts' own heights once `spare` more pixels are free (or
 * missing, when negative): an equal part per row, never under the limit (ADR-0004).
 */
export function rowShare(share: number, spare: number, grid: Grid): number {
  return Math.max(share + Math.trunc(spare / ROWS[grid]), -SHRINK_LIMIT);
}

/** What a filled workbench is kept in step with. */
export interface FilledParts {
  root: HTMLElement;
  grid: () => Grid;
  /** Redraws the charts with the rows' new share. */
  apply: () => void;
}

function heightUsed(root: HTMLElement): number {
  return [...root.children].reduce((sum, each) => sum + (each as HTMLElement).offsetHeight, 0);
}

/**
 * A workbench as tall as its container (a host's `height: 'fill'`): after the charts change or
 * the container is resized, the rows share what is left equally.
 */
export class FilledHeight {
  private rowsShare = 0;
  private frame: number | null = null;
  private readonly observer: ResizeObserver;

  constructor(private readonly parts: FilledParts) {
    parts.root.classList.add('cw-fills');
    this.observer = new ResizeObserver(this.settle);
    this.observer.observe(parts.root);
  }

  /** The pixels each row takes beyond its charts' own heights. */
  share = (): number => this.rowsShare;

  /** Measures on the next frame, when the charts just drawn have their heights. */
  settle = (): void => {
    this.frame ??= requestAnimationFrame(this.fit);
  };

  destroy = (): void => {
    this.observer.disconnect();
    if (this.frame !== null) cancelAnimationFrame(this.frame);
  };

  private fit = (): void => {
    this.frame = null;
    const { root, grid, apply } = this.parts;
    const next = rowShare(this.rowsShare, root.clientHeight - heightUsed(root), grid());
    if (next === this.rowsShare) return;
    this.rowsShare = next;
    apply();
  };
}
