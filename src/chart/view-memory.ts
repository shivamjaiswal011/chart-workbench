import type { KeyValueStorage } from '../page-storage';
import type { BarShape } from '../host-contract';
import type { IndicatorSet } from './indicator-set';

const STORAGE_PREFIX = 'chart-workbench:view:';
const STORED_VERSION = 1;

/** What is remembered of a chart between visits (P6): its security, timeframe and indicators. */
export interface RememberedView {
  /** The security last shown, for a catalogue host. */
  security: string | null;
  timeframe: string | null;
  indicators: IndicatorSet | null;
  /** The indicator ids offered when the set was saved, so a later one can open as its host asks. */
  offered: string[] | null;
  /** Candles or Volume width (ADR-0006); null opens on candles. */
  shape: BarShape | null;
}

const NOTHING: RememberedView = {
  security: null,
  timeframe: null,
  indicators: null,
  offered: null,
  shape: null,
};

const SHAPES: readonly BarShape[] = ['candles', 'volumeWidth'];
const shapeOrNull = (value: unknown) =>
  SHAPES.includes(value as BarShape) ? (value as BarShape) : null;

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((each) => typeof each === 'string');

/** Where a chart's view is kept between visits. */
export interface ViewMemory {
  read: () => RememberedView;
  /** Changes the fields given and keeps the rest as remembered. */
  write: (change: Partial<RememberedView>) => void;
}

function isIndicatorSet(value: unknown): value is IndicatorSet {
  const isChoice = (each: unknown) => {
    const choice = each as { id?: unknown; hidden?: unknown } | null;
    return typeof choice?.id === 'string' && typeof choice.hidden === 'boolean';
  };
  return Array.isArray(value) && value.every(isChoice);
}

const textOrNull = (value: unknown) => (typeof value === 'string' ? value : null);

function storedView(stored: string | null): RememberedView {
  if (stored === null) return NOTHING;
  try {
    const parsed = JSON.parse(stored) as Record<string, unknown> | null;
    if (parsed?.version !== STORED_VERSION) return NOTHING;
    const indicators = isIndicatorSet(parsed.indicators) ? parsed.indicators : null;
    return {
      security: textOrNull(parsed.security),
      timeframe: textOrNull(parsed.timeframe),
      indicators,
      offered: isTextList(parsed.offered) ? parsed.offered : null,
      shape: shapeOrNull(parsed.shape),
    };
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
  const read = () => storedView(storage.getItem(storageKey));
  const write: ViewMemory['write'] = (change) => {
    try {
      storage.setItem(
        storageKey,
        JSON.stringify({ version: STORED_VERSION, ...read(), ...change }),
      );
    } catch (error) {
      console.warn(`chart-workbench: the view under "${storageKey}" was not saved`, error);
    }
  };
  return { read, write };
}
