/** The part of the browser's storage the library uses, so a test can stand in for it. */
export interface KeyValueStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/**
 * The page's own storage, or null where it is closed to the page: reaching for `localStorage`
 * throws in a frame sandboxed from its origin. The reader's state then lasts the page (P6).
 */
export function pageStorage(): KeyValueStorage | null {
  try {
    return window.localStorage;
  } catch (error) {
    console.warn(
      'chart-workbench: this page has no storage, so nothing is kept after it closes',
      error,
    );
    return null;
  }
}
