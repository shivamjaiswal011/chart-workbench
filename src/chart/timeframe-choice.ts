import type { Timeframe } from '../host-contract';
import type { KeyValueStorage } from '../page-storage';

const STORAGE_PREFIX = 'chart-workbench:view:';
const STORED_VERSION = 1;

/**
 * The timeframe a chart opens on (docs/algorithms/timeframes.md, rule 1): the remembered one
 * if the host still sends it with bars, else the first that has bars, else none.
 */
export function chosenTimeframe(
  timeframes: Timeframe[],
  rememberedId: string | null,
): Timeframe | undefined {
  const withBars = timeframes.filter((timeframe) => timeframe.bars.length > 0);
  return withBars.find((timeframe) => timeframe.id === rememberedId) ?? withBars[0];
}

/** Where the reader's chosen timeframe is kept between visits (P6). */
export interface TimeframeMemory {
  read: () => string | null;
  write: (timeframeId: string) => void;
}

function storedTimeframe(stored: string | null): string | null {
  if (stored === null) return null;
  try {
    const { version, timeframe } = JSON.parse(stored) as { version?: number; timeframe?: unknown };
    return version === STORED_VERSION && typeof timeframe === 'string' ? timeframe : null;
  } catch {
    // Unreadable is the same as nothing remembered: the chart opens on its first timeframe.
    return null;
  }
}

/** The memory under the host's key; with no key or no storage, nothing is remembered. */
export function timeframeMemory(
  storage: KeyValueStorage | null,
  hostKey: string | undefined,
): TimeframeMemory {
  if (!storage || !hostKey) return { read: () => null, write: () => {} };
  const storageKey = STORAGE_PREFIX + hostKey;
  const write = (timeframe: string) => {
    try {
      storage.setItem(storageKey, JSON.stringify({ version: STORED_VERSION, timeframe }));
    } catch (error) {
      console.warn(`chart-workbench: the timeframe under "${storageKey}" was not saved`, error);
    }
  };
  return { read: () => storedTimeframe(storage.getItem(storageKey)), write };
}
