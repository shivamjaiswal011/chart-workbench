import type { BarShape, Links } from '../host-contract';

const SHAPES: readonly BarShape[] = ['candles', 'volumeWidth'];
import type { KeyValueStorage } from '../page-storage';
import {
  CELL_COUNT,
  GRIDS,
  type Arrangement,
  type CellView,
  type Grid,
  type Layout,
} from './workspace-state';

const STORAGE_PREFIX = 'chart-workbench:layouts:';
const STORED_VERSION = 1;

/** What is remembered of a catalogue host's workbench (rule 16). */
export interface Workspace {
  arrangement: Arrangement;
  layouts: Layout[];
  /** The name of the saved layout the arrangement came from; null when unsaved. */
  current: string | null;
  /** The reader's links; null until the reader first flips one (rule 18). */
  links: Links | null;
}

/** Where a workspace is kept between visits. */
export interface WorkspaceMemory {
  /** The remembered workspace, or null when there is none that can be read. */
  read: () => Workspace | null;
  write: (workspace: Workspace) => void;
}

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

/** A field a cell saved before it existed leaves out; null or a right value are kept. */
const absentNullOr = (value: unknown, isRight: (value: unknown) => boolean) =>
  value === undefined || value === null || isRight(value);

function isCell(value: unknown): value is CellView {
  if (!isFields(value) || typeof value.security !== 'string') return false;
  const timeframeIsRight = value.timeframe === null || typeof value.timeframe === 'string';
  return (
    absentNullOr(value.offered, Array.isArray) &&
    absentNullOr(value.shape, (shape) => SHAPES.includes(shape as BarShape)) &&
    timeframeIsRight &&
    (value.indicators === null || Array.isArray(value.indicators))
  );
}

/** A grid with exactly the cells it needs. */
function isArranged(value: unknown): value is { grid: Grid; cells: CellView[] } {
  if (!isFields(value) || !GRIDS.includes(value.grid as Grid)) return false;
  const { cells } = value;
  return (
    Array.isArray(cells) && cells.length === CELL_COUNT[value.grid as Grid] && cells.every(isCell)
  );
}

function isLinks(value: unknown): value is Links {
  return isFields(value) && typeof value.timeframe === 'boolean' && typeof value.zoom === 'boolean';
}

function isLayout(value: unknown): value is Layout {
  return isArranged(value) && typeof (value as Fields).name === 'string';
}

function storedWorkspace(stored: string | null): Workspace | null {
  if (stored === null) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!isFields(parsed) || parsed.version !== STORED_VERSION || !isArranged(parsed.arrangement))
      return null;
    const { arrangement } = parsed;
    const active = Number.isInteger(parsed.active) ? (parsed.active as number) : 0;
    const layouts = Array.isArray(parsed.layouts) ? parsed.layouts.filter(isLayout) : [];
    const current = typeof parsed.current === 'string' ? parsed.current : null;
    const within = Math.max(0, Math.min(active, arrangement.cells.length - 1));
    const links = isLinks(parsed.links) ? parsed.links : null;
    return { arrangement: { ...arrangement, active: within }, layouts, current, links };
  } catch {
    // Unreadable is the same as nothing remembered; the stored text is left in place.
    return null;
  }
}

/** The memory under the host's key; with no key or no storage, nothing is remembered. */
export function workspaceMemory(
  storage: KeyValueStorage | null,
  hostKey: string | undefined,
): WorkspaceMemory {
  if (!storage || !hostKey) return { read: () => null, write: () => {} };
  const storageKey = STORAGE_PREFIX + hostKey;
  const write = ({ arrangement, layouts, current, links }: Workspace) => {
    const { active, ...arranged } = arrangement;
    try {
      const kept = { arrangement: arranged, active, layouts, current, links };
      const stored = { version: STORED_VERSION, ...kept };
      storage.setItem(storageKey, JSON.stringify(stored));
    } catch (error) {
      console.warn(`chart-workbench: the layouts under "${storageKey}" were not saved`, error);
    }
  };
  return { read: () => storedWorkspace(storage.getItem(storageKey)), write };
}
