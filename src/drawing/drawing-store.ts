import { isDrawing } from './drawing-shape';
import type { Drawing } from './model';
import type { KeyValueStorage } from '../page-storage';

export type { KeyValueStorage };

const STORAGE_PREFIX = 'chart-workbench:drawings:';
/** The stored shape's version; a list written by another version is ignored, not migrated. */
export const STORED_VERSION = 1;

/** Where the reader's drawings are kept between visits (P6). */
export interface DrawingStore {
  read: () => Drawing[];
  write: (drawings: Drawing[]) => void;
}

/** The stored drawings that are whole; something else may have written into the list. */
function wholeDrawings(stored: unknown[], storageKey: string): Drawing[] {
  const whole = stored.filter(isDrawing);
  const dropped = stored.length - whole.length;
  if (dropped > 0)
    console.warn(`chart-workbench: dropped ${dropped} unreadable drawings under "${storageKey}"`);
  return whole;
}

function parsedDrawings(stored: string, storageKey: string): Drawing[] {
  try {
    const parsed: unknown = JSON.parse(stored);
    const { version, drawings } = parsed as { version?: number; drawings?: unknown[] };
    if (version === STORED_VERSION && Array.isArray(drawings))
      return wholeDrawings(drawings, storageKey);
    console.warn(`chart-workbench: ignoring drawings under "${storageKey}": version ${version}`);
  } catch (error) {
    console.warn(`chart-workbench: ignoring drawings under "${storageKey}": not JSON`, error);
  }
  return [];
}

/** The store for one host key. A list that can't be read is left in place and read as empty. */
export function drawingStore(storage: KeyValueStorage, hostKey: string): DrawingStore {
  const storageKey = STORAGE_PREFIX + hostKey;
  return {
    read: () => {
      const stored = storage.getItem(storageKey);
      return stored === null ? [] : parsedDrawings(stored, storageKey);
    },
    write: (drawings) => {
      try {
        storage.setItem(storageKey, JSON.stringify({ version: STORED_VERSION, drawings }));
      } catch (error) {
        // Storage full or blocked: the drawings stay on the chart until the page closes.
        console.warn(`chart-workbench: drawings under "${storageKey}" were not saved`, error);
      }
    },
  };
}

/** A store that keeps nothing: for a host with no key, or a page whose storage is closed to it. */
export const FORGETFUL_STORE: DrawingStore = { read: () => [], write: () => {} };

/** The store under the host's key; with no key or no storage, the drawings last the page. */
export function pageDrawingStore(
  storage: KeyValueStorage | null,
  hostKey: string | undefined,
): DrawingStore {
  return storage && hostKey ? drawingStore(storage, hostKey) : FORGETFUL_STORE;
}
