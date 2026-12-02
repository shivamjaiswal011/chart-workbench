import { isDrawing } from './drawing-shape';
import type { Drawing } from './model';

const STORAGE_PREFIX = 'chart-workbench:drawings:';
/** The stored shape's version; a list written by another version is ignored, not migrated. */
export const STORED_VERSION = 1;

/** The part of the browser's storage the store uses, so a test can stand in for it. */
export interface KeyValueStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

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

/**
 * The store under the host's key in the page's own storage. Reaching for `localStorage` throws
 * in a frame sandboxed from its origin, so that is tried here, and the drawings then last the page.
 */
export function pageDrawingStore(hostKey: string | undefined): DrawingStore {
  if (!hostKey) return FORGETFUL_STORE;
  try {
    return drawingStore(window.localStorage, hostKey);
  } catch (error) {
    console.warn(
      'chart-workbench: this page has no storage, so drawings last until it closes',
      error,
    );
    return FORGETFUL_STORE;
  }
}
