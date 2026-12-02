import { describe, expect, it, vi } from 'vitest';
import { anchorForClick, axisPosition, type Timeline } from './anchor-position';
import { drawingStore, STORED_VERSION, type KeyValueStorage } from './drawing-store';
import {
  afterChange,
  afterRedo,
  afterUndo,
  EMPTY_HISTORY,
  HISTORY_DEPTH,
  type DrawingsState,
} from './history';
import { nearestDrawing, type LabelSize } from './hit-test';
import { DEFAULT_STYLE, type Drawing } from './model';
import { band, boxCorners, label, line } from './shapes';

const DAILY: Timeline = {
  times: ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-09'],
  anchorBy: 'time',
  isWhereDrawn: true,
};
const WEEKLY: Timeline = {
  times: ['2026-11-02', '2026-11-09'],
  anchorBy: 'time',
  isWhereDrawn: false,
};

function drawingNamed(id: string): Drawing {
  const anchors = [{ time: '2026-11-04', price: 100, barsPast: 0 }];
  return {
    id,
    tool: 'horizontal-line',
    timeframe: 'D',
    anchors,
    style: DEFAULT_STYLE,
    locked: false,
    hidden: false,
    text: '',
  };
}

describe('an anchor on the time axis', () => {
  const wednesday = { time: '2026-11-04', price: 100, barsPast: 0 };

  it('sits on its own bar where it was drawn, and on the bar holding its date on a longer timeframe', () => {
    expect(axisPosition(wednesday, DAILY)).toBe(2);
    expect(axisPosition(wednesday, WEEKLY)).toBe(0);
  });

  it('has no position when its date is before the first bar', () => {
    expect(axisPosition({ ...wednesday, time: '2026-10-30' }, DAILY)).toBeUndefined();
  });

  it('keeps its bars past the end only where it was drawn', () => {
    const pastTheEnd = { time: '2026-11-09', price: 100, barsPast: 3 };
    expect(axisPosition(pastTheEnd, DAILY)).toBe(7);
    expect(axisPosition(pastTheEnd, WEEKLY)).toBe(1);
  });

  it('is its bar number on a chart anchored by position, whatever the times are', () => {
    const blind: Timeline = { times: [86400, 172800], anchorBy: 'position', isWhereDrawn: true };
    expect(axisPosition({ time: 12, price: 100, barsPast: 0 }, blind)).toBe(12);
  });
});

describe('a click on the time axis', () => {
  it('takes the clicked bar, the first bar when left of it, and counts bars past the last', () => {
    expect(anchorForClick({ bar: 1, price: 50 }, DAILY)).toEqual({
      time: '2026-11-03',
      price: 50,
      barsPast: 0,
    });
    expect(anchorForClick({ bar: -4, price: 50 }, DAILY).time).toBe('2026-11-02');
    expect(anchorForClick({ bar: 6, price: 50 }, DAILY)).toEqual({
      time: '2026-11-09',
      price: 50,
      barsPast: 2,
    });
  });

  it('round-trips through its axis position', () => {
    const anchor = anchorForClick({ bar: 6, price: 50 }, DAILY);
    expect(axisPosition(anchor, DAILY)).toBe(6);
  });
});

describe('hit test', () => {
  const sizeOf: LabelSize = (text) => ({ width: text.length * 6, height: 12 });
  const segment = { id: 'segment', shapes: [line({ x: 0, y: 100 }, { x: 100, y: 100 })] };

  it('selects a line within 6 px and not beyond', () => {
    expect(nearestDrawing([segment], { x: 50, y: 105 }, sizeOf)).toBe('segment');
    expect(nearestDrawing([segment], { x: 50, y: 107 }, sizeOf)).toBeUndefined();
    expect(nearestDrawing([segment], { x: 110, y: 100 }, sizeOf)).toBeUndefined();
  });

  it('selects a band anywhere inside it', () => {
    const box = { id: 'box', shapes: [band(boxCorners({ x: 0, y: 0 }, { x: 50, y: 50 }))] };
    expect(nearestDrawing([box], { x: 25, y: 25 }, sizeOf)).toBe('box');
  });

  it("selects a label inside its text's box, which sits above its point", () => {
    const note = { id: 'note', shapes: [label({ x: 10, y: 50 }, 'spring')] };
    expect(nearestDrawing([note], { x: 30, y: 44 }, sizeOf)).toBe('note');
    expect(nearestDrawing([note], { x: 30, y: 70 }, sizeOf)).toBeUndefined();
  });

  it('gives a tie to the drawing made last, and otherwise the nearest', () => {
    const later = { ...segment, id: 'later' };
    const nearer = { id: 'nearer', shapes: [line({ x: 0, y: 103 }, { x: 100, y: 103 })] };
    expect(nearestDrawing([segment, later], { x: 50, y: 104 }, sizeOf)).toBe('later');
    expect(nearestDrawing([nearer, segment], { x: 50, y: 104 }, sizeOf)).toBe('nearer');
  });
});

describe('undo and redo', () => {
  const empty: DrawingsState = { drawings: [], history: EMPTY_HISTORY };
  const withOne = afterChange(empty, [drawingNamed('a')]);

  it('returns to the list before a change, then forward again', () => {
    expect(afterUndo(withOne).drawings).toEqual([]);
    expect(afterRedo(afterUndo(withOne)).drawings).toEqual(withOne.drawings);
  });

  it('changes nothing when there is nothing to undo or redo', () => {
    expect(afterUndo(empty)).toBe(empty);
    expect(afterRedo(withOne)).toBe(withOne);
  });

  it('forgets what could be redone once a new change is made', () => {
    const changedAgain = afterChange(afterUndo(withOne), [drawingNamed('b')]);
    expect(afterRedo(changedAgain)).toBe(changedAgain);
  });

  it('keeps only the last 50 changes', () => {
    let state = empty;
    for (let change = 0; change < HISTORY_DEPTH + 5; change++)
      state = afterChange(state, [drawingNamed(`${change}`)]);
    expect(state.history.undoable).toHaveLength(HISTORY_DEPTH);
  });
});

describe('the drawing store', () => {
  function memoryStorage(
    initial: Record<string, string> = {},
  ): KeyValueStorage & { items: Map<string, string> } {
    const items = new Map(Object.entries(initial));
    return {
      items,
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => void items.set(key, value),
    };
  }
  const KEY = 'chart-workbench:drawings:nifty50';

  it('reads back what it wrote, under the host key', () => {
    const storage = memoryStorage();
    drawingStore(storage, 'nifty50').write([drawingNamed('a')]);
    expect(storage.items.has(KEY)).toBe(true);
    expect(drawingStore(storage, 'nifty50').read()).toEqual([drawingNamed('a')]);
  });

  it('reads nothing stored as no drawings', () => {
    expect(drawingStore(memoryStorage(), 'nifty50').read()).toEqual([]);
  });

  it('ignores a list of another version or one that is not JSON, and leaves it in place', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const otherVersion = JSON.stringify({
      version: STORED_VERSION + 1,
      drawings: [drawingNamed('a')],
    });
    for (const stored of [otherVersion, '{not json']) {
      const storage = memoryStorage({ [KEY]: stored });
      expect(drawingStore(storage, 'nifty50').read()).toEqual([]);
      expect(storage.items.get(KEY)).toBe(stored);
    }
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('keeps going when the browser refuses to save', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const full: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(() => drawingStore(full, 'nifty50').write([drawingNamed('a')])).not.toThrow();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
