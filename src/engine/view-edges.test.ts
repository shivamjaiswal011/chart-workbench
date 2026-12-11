import { describe, expect, it } from 'vitest';
import {
  edgesOfRange,
  isFirstShown,
  openingRange,
  rangeOnBars,
  type BarRange,
  type LinkedView,
} from './view-edges';

const mondayToFriday = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06'];
const fromWednesday = ['2026-11-04', '2026-11-05', '2026-11-06'];
const toWednesday = ['2026-11-02', '2026-11-03', '2026-11-04'];

/** The view a daily chart on these bars shows over the range, as linking passes it on. */
function dailyView(times: string[], range: BarRange): LinkedView {
  const edges = edgesOfRange(times, range);
  if (!edges) throw new Error('no bars');
  return { timeframe: 'D', edges, times };
}

describe('a view carried to another chart (rule 21)', () => {
  it('lands on the same bars of a chart with the same bars', () => {
    const view = dailyView(mondayToFriday, { from: 1, to: 3 });
    expect(rangeOnBars(mondayToFriday, 'D', view)).toEqual({ from: 1, to: 3 });
  });

  it('keeps the room past the last bar', () => {
    const view = dailyView(mondayToFriday, { from: 0.5, to: 9 });
    expect(view.edges.to).toEqual({ time: '2026-11-06', barsPast: 5 });
    expect(rangeOnBars(mondayToFriday, 'D', view)).toEqual({ from: 0.5, to: 9 });
  });

  it('places each edge by its date on a chart whose bars start later', () => {
    const view = dailyView(mondayToFriday, { from: 2, to: 4 });
    expect(rangeOnBars(fromWednesday, 'D', view)).toEqual({ from: 0, to: 2 });
  });

  it("leaves room for the leading chart's bars before a chart's first bar, so dates line up", () => {
    // Monday on the leading chart is two bars before Wednesday, the follower's first bar.
    const view = dailyView(mondayToFriday, { from: -0.5, to: 4 });
    expect(rangeOnBars(fromWednesday, 'D', view)).toEqual({ from: -2.5, to: 2 });
  });

  it("leaves room for the leading chart's bars after a chart's last bar", () => {
    const view = dailyView(mondayToFriday, { from: 0, to: 6 });
    expect(rangeOnBars(toWednesday, 'D', view)).toEqual({ from: 0, to: 6 });
  });

  it('gives nothing for a chart with no bars', () => {
    expect(edgesOfRange([], { from: 0, to: 1 })).toBeNull();
    expect(rangeOnBars([], 'D', dailyView(mondayToFriday, { from: 0, to: 4 }))).toBeNull();
  });
});

describe('a view carried to another timeframe', () => {
  const weeks = ['2026-10-26', '2026-11-02'];

  it("places each edge on the week holding it, without daily bars past or the leading chart's bars", () => {
    const view = dailyView(mondayToFriday, { from: -0.4, to: 9 });
    expect(rangeOnBars(weeks, 'W', view)).toEqual({ from: 1, to: 1 });
  });

  it('puts an edge before the first week on the first week', () => {
    const view = dailyView(['2026-10-19', ...mondayToFriday], { from: 0, to: 5 });
    expect(rangeOnBars(['2026-11-02'], 'W', view)).toEqual({ from: 0, to: 0 });
  });
});

describe('isFirstShown', () => {
  it('is a hidden container given a width', () => {
    expect(isFirstShown(0, 390)).toBe(true);
  });

  it('is not a shown container resized or a hidden one staying hidden', () => {
    expect(isFirstShown(390, 768)).toBe(false);
    expect(isFirstShown(0, 0)).toBe(false);
  });
});

describe('the view a chart opens on', () => {
  it('is the latest bars the host asks for, with the room after the last', () => {
    expect(openingRange(2500, 250, 5)).toEqual({ from: 2250, to: 2504 });
  });

  it('fits every bar when the host asks for none or for more than there are', () => {
    expect(openingRange(2500, undefined, 5)).toBeNull();
    expect(openingRange(120, 250, 5)).toBeNull();
  });
});
