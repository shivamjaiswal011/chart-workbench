import { describe, expect, it, vi } from 'vitest';
import type { Indicator, Timeframe } from '../host-contract';
import {
  entriesFor,
  menuGroups,
  offeredSoFar,
  startingSet,
  toggled,
  withHiddenFlipped,
} from './indicator-set';
import { viewMemory } from './view-memory';

const bar = (time: string) => ({ time, open: 1, high: 2, low: 1, close: 2, volume: 1 });
const DAILY: Timeframe = { id: 'D', label: 'Daily', bars: [bar('2026-11-02'), bar('2026-11-03')] };
const WEEKLY: Timeframe = { id: 'W', label: 'Weekly', bars: [bar('2026-11-02')] };
const line = {
  kind: 'line' as const,
  name: '',
  colour: 'blue',
  points: [{ time: '2026-11-02', value: 1 }],
};

function indicator(id: string, change: Partial<Indicator> = {}): Indicator {
  return { id, name: id, family: 'Readings', placement: 'pane', plots: { D: [line] }, ...change };
}

const AVERAGE = indicator('average', {
  placement: 'price',
  shownAtStart: true,
  family: 'On the price',
});
const DELIVERY = indicator('delivery', { shownAtStart: true, unavailable: { W: 'daily only' } });
const OWNERSHIP = indicator('ownership', { plots: { D: [line], W: [line] }, family: 'Ownership' });
const HOST = [AVERAGE, DELIVERY, OWNERSHIP];
const idsOf = (entries: { indicator: Indicator }[]) => entries.map((entry) => entry.indicator.id);

describe('the set a chart opens with', () => {
  it("is the host's shown-at-start indicators when nothing is remembered", () => {
    expect(startingSet(HOST, null)).toEqual([
      { id: 'average', hidden: false },
      { id: 'delivery', hidden: false },
    ]);
  });

  it('is the remembered one, without an id the host no longer sends', () => {
    const indicators = [
      { id: 'ownership', hidden: true },
      { id: 'gone', hidden: false },
    ];
    const offered = HOST.map((indicator) => indicator.id);
    expect(startingSet(HOST, { indicators, offered })).toEqual([{ id: 'ownership', hidden: true }]);
  });

  it('stays empty when the reader had removed everything', () => {
    const offered = HOST.map((indicator) => indicator.id);
    expect(startingSet(HOST, { indicators: [], offered })).toEqual([]);
  });

  it('adds a shown-at-start indicator first offered since the set was saved', () => {
    const saved = {
      indicators: [{ id: 'ownership', hidden: false }],
      offered: ['ownership', 'delivery'],
    };
    expect(startingSet(HOST, saved).map((choice) => choice.id)).toEqual(['ownership', 'average']);
  });

  it('keeps away a shown-at-start indicator the reader removed after it was offered', () => {
    const saved = { indicators: [], offered: ['average', 'delivery', 'ownership'] };
    expect(startingSet(HOST, saved)).toEqual([]);
  });

  it('brings back once the shown-at-start indicators of a set saved before offers were kept', () => {
    const saved = { indicators: [{ id: 'ownership', hidden: false }], offered: null };
    expect(startingSet(HOST, saved).map((choice) => choice.id)).toEqual([
      'ownership',
      'average',
      'delivery',
    ]);
  });
});

describe('the ids offered so far', () => {
  it("keep another security's ids beside this one's", () => {
    expect(offeredSoFar(['group-only'], HOST)).toEqual([
      'group-only',
      'average',
      'delivery',
      'ownership',
    ]);
  });
});

describe('changing the set', () => {
  const set = startingSet(HOST, null);

  it('adds a ticked indicator at the end and removes an unticked one', () => {
    expect(toggled(set, 'ownership').map((choice) => choice.id)).toEqual([
      'average',
      'delivery',
      'ownership',
    ]);
    expect(toggled(set, 'average').map((choice) => choice.id)).toEqual(['delivery']);
  });

  it('hides and shows an indicator in its place', () => {
    const hidden = withHiddenFlipped(set, 'average');
    expect(hidden).toEqual([
      { id: 'average', hidden: true },
      { id: 'delivery', hidden: false },
    ]);
    expect(withHiddenFlipped(hidden, 'average')).toEqual(set);
  });
});

describe('the set on a timeframe', () => {
  it("puts price indicators first in the host's order, then panes in the order added", () => {
    const set = [
      { id: 'ownership', hidden: false },
      { id: 'delivery', hidden: false },
      { id: 'average', hidden: false },
    ];
    expect(idsOf(entriesFor(set, { indicators: HOST, timeframe: DAILY }))).toEqual([
      'average',
      'ownership',
      'delivery',
    ]);
  });

  it('marks a hidden indicator, keeping its plots for when it is shown again', () => {
    const [entry] = entriesFor([{ id: 'delivery', hidden: true }], {
      indicators: HOST,
      timeframe: DAILY,
    });
    expect(entry).toMatchObject({ state: 'hidden', reason: '' });
    expect(entry?.plots).toHaveLength(1);
  });

  it("marks one with no plots here, with the host's reason or a plain one", () => {
    const set = [
      { id: 'delivery', hidden: false },
      { id: 'average', hidden: false },
    ];
    const entries = entriesFor(set, { indicators: HOST, timeframe: WEEKLY });
    expect(entries.map((entry) => [entry.indicator.id, entry.state, entry.reason])).toEqual([
      ['average', 'unavailable', 'Not on Weekly'],
      ['delivery', 'unavailable', 'daily only'],
    ]);
  });

  it('drops a plot point at a time the timeframe has no bar for', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const offBars = { ...line, points: [...line.points, { time: '2027-01-01', value: 2 }] };
    const set = [{ id: 'x', hidden: false }];
    const [entry] = entriesFor(set, {
      indicators: [indicator('x', { plots: { D: [offBars] } })],
      timeframe: DAILY,
    });
    expect(entry?.plots[0]).toMatchObject({ points: [{ time: '2026-11-02', value: 1 }] });
    warn.mockRestore();
  });
});

describe('the menu', () => {
  it("groups the host's indicators by family, in the host's order", () => {
    expect(menuGroups(HOST, '').map((group) => group.family)).toEqual([
      'On the price',
      'Readings',
      'Ownership',
    ]);
  });

  it('searches names and families, whatever the case, and drops an emptied family', () => {
    expect(
      menuGroups(HOST, 'OWNER').map((group) =>
        idsOf(group.indicators.map((each) => ({ indicator: each }))),
      ),
    ).toEqual([['ownership']]);
    expect(menuGroups(HOST, 'on the price')).toHaveLength(1);
    expect(menuGroups(HOST, 'nothing like it')).toEqual([]);
  });
});

describe("a chart's remembered view", () => {
  const memoryStorage = (items = new Map<string, string>()) => ({
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  const KEY = 'chart-workbench:view:nifty50';

  it('comes back under the same host key, and not under another', () => {
    const storage = memoryStorage();
    const view = { timeframe: 'W', indicators: [{ id: 'ownership', hidden: true }] };
    viewMemory(storage, 'nifty50').write(view);
    expect(viewMemory(storage, 'nifty50').read()).toEqual({
      security: null,
      offered: null,
      shape: null,
      ...view,
    });
    expect(viewMemory(storage, 'reliance').read()).toEqual({
      security: null,
      timeframe: null,
      indicators: null,
      offered: null,
      shape: null,
    });
  });

  it('reads a view stored before indicators were kept as a timeframe alone', () => {
    const storage = memoryStorage(new Map([[KEY, JSON.stringify({ version: 1, timeframe: 'M' })]]));
    expect(viewMemory(storage, 'nifty50').read()).toEqual({
      security: null,
      timeframe: 'M',
      indicators: null,
      offered: null,
      shape: null,
    });
  });

  it('keeps the bar shape and reads an unknown one as none', () => {
    const memory = viewMemory(memoryStorage(), 'nifty50');
    memory.write({ shape: 'volumeWidth' });
    expect(memory.read().shape).toBe('volumeWidth');
    const odd = JSON.stringify({ version: 1, shape: 'heikinAshi' });
    expect(viewMemory(memoryStorage(new Map([[KEY, odd]])), 'nifty50').read().shape).toBeNull();
  });

  it('changes only the fields it is given', () => {
    const memory = viewMemory(memoryStorage(), 'nifty50');
    memory.write({ timeframe: 'W', indicators: [] });
    memory.write({ security: 'TCS' });
    expect(memory.read()).toEqual({
      security: 'TCS',
      timeframe: 'W',
      indicators: [],
      offered: null,
      shape: null,
    });
  });

  it('reads a malformed set, a wrong version or broken text as nothing remembered', () => {
    const cases = ['{not json', 'null', JSON.stringify({ version: 2, timeframe: 'W' })];
    for (const stored of cases) {
      const read = viewMemory(memoryStorage(new Map([[KEY, stored]])), 'nifty50').read();
      expect(read).toEqual({
        security: null,
        timeframe: null,
        indicators: null,
        offered: null,
        shape: null,
      });
    }
    const oddSet = JSON.stringify({ version: 1, timeframe: 'W', indicators: [{ id: 7 }] });
    expect(
      viewMemory(memoryStorage(new Map([[KEY, oddSet]])), 'nifty50').read().indicators,
    ).toBeNull();
  });

  it('remembers nothing with no key or no storage, and keeps going when saving is refused', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(viewMemory(null, 'nifty50').read().timeframe).toBeNull();
    expect(viewMemory(memoryStorage(), undefined).read().timeframe).toBeNull();
    expect(() =>
      viewMemory(full, 'nifty50').write({ timeframe: 'W', indicators: [] }),
    ).not.toThrow();
    warn.mockRestore();
  });
});

describe("an indicator's plots on the price", () => {
  const dots = {
    kind: 'dots' as const,
    marks: [{ time: '2026-11-02', side: 'above' as const, text: 'put line broken' }],
  };
  const pcr = indicator('pcr', { pricePlots: { D: [dots], W: [dots] } });

  it('come with its entry on a timeframe, beside its pane plots', () => {
    const [entry] = entriesFor([{ id: 'pcr', hidden: false }], {
      indicators: [pcr],
      timeframe: DAILY,
    });
    expect(entry).toMatchObject({ state: 'shown', plots: [line], pricePlots: [dots] });
  });

  it('keep it available on a timeframe where only they exist', () => {
    const [entry] = entriesFor([{ id: 'pcr', hidden: false }], {
      indicators: [pcr],
      timeframe: WEEKLY,
    });
    expect(entry).toMatchObject({ state: 'shown', plots: [], pricePlots: [dots] });
  });
});
