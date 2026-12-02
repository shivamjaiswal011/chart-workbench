import type { Grid } from './workspace-state';

const CELLS_PER_ROW: Record<Grid, number> = { one: 1, 'side-by-side': 2, stacked: 1, four: 2 };

/**
 * How much taller each chart must be for the cells of a row to be the same height
 * (securities-grid-and-layouts.md, rule 10a): a row is as tall as its tallest chart. A cell with
 * no chart (loading, a message) has no height of its own and takes nothing.
 */
export function extraHeights(heights: (number | undefined)[], grid: Grid): number[] {
  const perRow = CELLS_PER_ROW[grid];
  return heights.map((height, index) => {
    if (height === undefined) return 0;
    const rowStart = index - (index % perRow);
    const row = heights.slice(rowStart, rowStart + perRow).filter((each) => each !== undefined);
    return Math.max(...row) - height;
  });
}
