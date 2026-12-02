import type { KeyValueStorage } from '../page-storage';
import type { IndicatorSet } from './indicator-set';

const STORAGE_PREFIX = 'chart-workbench:view:';
const STORED_VERSION = 1;

/** What is remembered of a chart between visits (P6): its timeframe and its indicators. */
export interface RememberedView {
  timeframe: string | null;
  indicators: IndicatorSet | null;
}

const NOTHING: RememberedView = { timeframe: null, indicators: null };

/** Where a chart's view is kept between visits. */
export interface ViewMemory {
  read: () => RememberedView;
  write: (view: { timeframe: string; indicators: IndicatorSet }) => void;
}

function isIndicatorSet(value: unknown): value is IndicatorSet {
  const isChoice = (each: unknown) => {
    const choice = each as { id?: unknown; hidden?: unknown } | null;
    return typeof choice?.id === 'string' && typeof choice.hidden === 'boolean';
  };
  return Array.isArray(value) && value.every(isChoice);
}

function storedView(stored: string | null): RememberedView {
  if (stored === null) return NOTHING;
  try {
    const parsed = JSON.parse(stored) as {
      version?: number;
      timeframe?: unknown;
      indicators?: unknown;
    };
    if (parsed?.version !== STORED_VERSION) return NOTHING;
    const timeframe = typeof parsed.timeframe === 'string' ? parsed.timeframe : null;
    return { timeframe, indicators: isIndicatorSet(parsed.indicators) ? parsed.indicators : null };
  } catch {
    // Unreadable is the same as nothing remembered: the chart opens as the host set it.
    return NOTHING;
  }
}

/** The memory under the host's key; with no key or no storage, nothing is remembered. */
export function viewMemory(
  storage: KeyValueStorage | null,
  hostKey: string | undefined,
): ViewMemory {
  if (!storage || !hostKey) return { read: () => NOTHING, write: () => {} };
  const storageKey = STORAGE_PREFIX + hostKey;
  const write: ViewMemory['write'] = (view) => {
    try {
      storage.setItem(storageKey, JSON.stringify({ version: STORED_VERSION, ...view }));
    } catch (error) {
      console.warn(`chart-workbench: the view under "${storageKey}" was not saved`, error);
    }
  };
  return { read: () => storedView(storage.getItem(storageKey)), write };
}
