import { describe, expect, it } from 'vitest';
import type { LinkedView } from '../engine/view-edges';
import { alignFitted, spreadTimeframe, spreadView, type LinkedCell } from './links';

const viewOn = (time: string): LinkedView => ({
  timeframe: 'D',
  edges: { from: { time, barsPast: 0 }, to: { time, barsPast: 3 } },
  times: [time],
});

/** A cell that records what it was told, showing `view` until told to follow another. */
function fakeCell(view: LinkedView | null) {
  const told = { timeframes: [] as string[], followed: [] as LinkedView[] };
  const cell: LinkedCell = {
    showTimeframe: (id) => void told.timeframes.push(id),
    linkedView: () => view,
    follow: (other) => void told.followed.push(other),
  };
  return { cell, told };
}

describe('a linked timeframe (rule 19)', () => {
  it('reaches every chart but the one it was picked on', () => {
    const charts = [fakeCell(null), fakeCell(null), fakeCell(null)];
    spreadTimeframe(
      charts.map((each) => each.cell),
      1,
      'W',
    );
    expect(charts.map((each) => each.told.timeframes)).toEqual([['W'], [], ['W']]);
  });
});

describe('a linked zoom (rules 20 and 22)', () => {
  it("gives every other chart the moved chart's view", () => {
    const moved = viewOn('2026-11-02');
    const charts = [fakeCell(moved), fakeCell(viewOn('2026-10-01'))];
    spreadView(
      charts.map((each) => each.cell),
      0,
    );
    expect(charts.map((each) => each.told.followed)).toEqual([[], [moved]]);
  });

  it('passes nothing on from a chart that shows no bars yet', () => {
    const charts = [fakeCell(null), fakeCell(viewOn('2026-10-01'))];
    spreadView(
      charts.map((each) => each.cell),
      0,
    );
    expect(charts[1]?.told.followed).toEqual([]);
  });

  it("brings a chart drawn afresh to the active chart's view", () => {
    const active = viewOn('2026-11-02');
    const charts = [fakeCell(active), fakeCell(viewOn('2026-10-01'))];
    alignFitted(
      charts.map((each) => each.cell),
      1,
      0,
    );
    expect(charts.map((each) => each.told.followed)).toEqual([[], [active]]);
  });

  it('gives the others the view of the active chart when it is the one drawn afresh', () => {
    const active = viewOn('2026-11-02');
    const charts = [fakeCell(viewOn('2026-10-01')), fakeCell(active)];
    alignFitted(
      charts.map((each) => each.cell),
      1,
      1,
    );
    expect(charts.map((each) => each.told.followed)).toEqual([[active], []]);
  });
});
