import type { IndicatorSet } from '../chart/indicator-set';
import type { BarShape, Grid, OpeningArrangement } from '../host-contract';

export type { Grid } from '../host-contract';

export const GRIDS: readonly Grid[] = ['one', 'side-by-side', 'stacked', 'four'];
export const CELL_COUNT: Record<Grid, number> = { one: 1, 'side-by-side': 2, stacked: 2, four: 4 };

/** What one cell of the grid shows. */
export interface CellView {
  security: string;
  /** The timeframe's id; null opens on the security's first timeframe with bars. */
  timeframe: string | null;
  /** The reader's indicators; null opens with the host's `shownAtStart`. */
  indicators: IndicatorSet | null;
  /** The indicator ids offered when the set was saved; absent in a cell saved before they were kept. */
  offered?: string[] | null;
  /** Candles or Volume width; absent in a cell saved before the switch. */
  shape?: BarShape | null;
}

/** The charts on screen: the grid, each cell's view, and which cell the controls act on. */
export interface Arrangement {
  grid: Grid;
  cells: CellView[];
  active: number;
}

/** A named arrangement, without which cell was active (rule 13). */
export interface Layout {
  name: string;
  grid: Grid;
  cells: CellView[];
}

/**
 * The arrangement on another grid (rule 9). Growing fills each new cell with the active cell's
 * view; shrinking keeps the first cells, and the active one in the last kept place if it would go.
 */
export function onGrid(arrangement: Arrangement, grid: Grid): Arrangement {
  const count = CELL_COUNT[grid];
  const { cells, active } = arrangement;
  const activeView = cells[active] ?? cells[0];
  if (!activeView) return { ...arrangement, grid };
  const kept = cells.slice(0, count);
  if (active >= count) kept[count - 1] = activeView;
  while (kept.length < count) kept.push({ ...activeView });
  return { grid, cells: kept, active: Math.min(active, count - 1) };
}

/**
 * The host's opening arrangement (rule 23): its grid and securities, each cell keeping the
 * timeframe, indicators and bar shape remembered for its place.
 */
export function opened(opens: OpeningArrangement, remembered: Arrangement | null): Arrangement {
  const cells = opens.securities.map((security, index) => {
    const kept = remembered?.cells[index];
    return {
      security,
      timeframe: kept?.timeframe ?? null,
      indicators: kept?.indicators ?? null,
      offered: kept?.offered ?? null,
      shape: kept?.shape ?? null,
    };
  });
  return { grid: opens.grid, cells, active: 0 };
}

/** The arrangement with one cell's view changed. */
export function withCell(
  arrangement: Arrangement,
  index: number,
  change: Partial<CellView>,
): Arrangement {
  const cells = arrangement.cells.map((cell, at) => (at === index ? { ...cell, ...change } : cell));
  return { ...arrangement, cells };
}

const MOST_NAME_LENGTH = 40;
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Why a name can't be used for a layout, or null when it can (rule 17). */
export function nameProblem(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return 'Give the layout a name.';
  return trimmed.length > MOST_NAME_LENGTH
    ? `Keep the name to ${MOST_NAME_LENGTH} characters.`
    : null;
}

/** The saved layout of that name, whatever its case. */
export function findLayout(layouts: Layout[], name: string): Layout | undefined {
  return layouts.find((layout) => sameName(layout.name, name));
}

/** The layouts with the arrangement saved under the name, replacing one of the same name. */
export function withSaved(layouts: Layout[], name: string, arrangement: Arrangement): Layout[] {
  const saved: Layout = { name: name.trim(), grid: arrangement.grid, cells: arrangement.cells };
  const exists = findLayout(layouts, name) !== undefined;
  return exists
    ? layouts.map((layout) => (sameName(layout.name, name) ? saved : layout))
    : [...layouts, saved];
}

export function withoutLayout(layouts: Layout[], name: string): Layout[] {
  return layouts.filter((layout) => !sameName(layout.name, name));
}

/** Whether the arrangement differs from the layout: its grid or what any cell shows. */
export function differsFrom(arrangement: Arrangement, layout: Layout): boolean {
  const shape = ({ grid, cells }: { grid: Grid; cells: CellView[] }) =>
    JSON.stringify({ grid, cells });
  return shape(arrangement) !== shape(layout);
}
