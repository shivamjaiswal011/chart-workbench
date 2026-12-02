import { describe, expect, it } from 'vitest';
import type { Timeline } from './anchor-position';
import { canMove, restyled, shifted, withAnchor, withChanged, withoutDrawing } from './edit';
import { DEFAULT_STYLE, type Anchor, type Drawing } from './model';
import { afterClick, previewAnchors, type Placing } from './placement';
import { scene, type PaneGeometry, type SceneAxis } from './scene';
import { POSITION } from './tools/position';
import { HORIZONTAL_LINE, RAY, TREND_LINE } from './tools/lines';

const TIMES = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06'];
const DAILY: Timeline = { times: TIMES, anchorBy: 'time', isWhereDrawn: true };
const AXIS: SceneAxis = { times: TIMES, anchorBy: 'time', timeframe: 'D' };
const PANE: PaneGeometry = {
  width: 400,
  height: 300,
  yOfPrice: (price) => 300 - price,
  xOfBar: (bar) => bar * 10,
};
const at = (time: string, price: number): Anchor => ({ time, price, barsPast: 0 });
const placing = (tool: Placing['tool']): Placing => ({ tool, timeframe: 'D', clicked: [] });

function drawing(change: Partial<Drawing> = {}): Drawing {
  const anchors = [at('2026-11-02', 100), at('2026-11-04', 120)];
  return {
    id: 'a',
    tool: 'trend-line',
    timeframe: 'D',
    anchors,
    style: DEFAULT_STYLE,
    locked: false,
    hidden: false,
    text: '',
    ...change,
  };
}

describe('placing a drawing', () => {
  it('takes one anchor per click and finishes at the last', () => {
    const first = afterClick(placing(TREND_LINE), at('2026-11-02', 100), DAILY);
    expect(first.kind).toBe('continued');
    const second =
      first.kind === 'continued' && afterClick(first.placing, at('2026-11-04', 120), DAILY);
    expect(second).toMatchObject({
      kind: 'finished',
      drawing: { tool: 'trend-line', timeframe: 'D' },
    });
  });

  it('finishes a one-click tool at once', () => {
    expect(afterClick(placing(HORIZONTAL_LINE), at('2026-11-02', 100), DAILY).kind).toBe(
      'finished',
    );
  });

  it("refuses a click the tool's rule forbids, leaving the placing as it was", () => {
    const started: Placing = { ...placing(RAY), clicked: [at('2026-11-02', 100)] };
    expect(afterClick(started, at('2026-11-02', 130), DAILY)).toEqual({ kind: 'refused' });
  });

  it('gives a position its target when the stop is clicked', () => {
    const started: Placing = { ...placing(POSITION), clicked: [at('2026-11-02', 100)] };
    const outcome = afterClick(started, at('2026-11-05', 98), DAILY);
    expect(
      outcome.kind === 'finished' && outcome.drawing.anchors.map((anchor) => anchor.price),
    ).toEqual([100, 98, 104]);
  });

  it('previews with the cursor as the next anchor, and the target once the stop is under it', () => {
    const started: Placing = { ...placing(POSITION), clicked: [at('2026-11-02', 100)] };
    expect(previewAnchors(started, at('2026-11-05', 98))).toHaveLength(3);
    expect(previewAnchors(placing(POSITION), at('2026-11-02', 100))).toHaveLength(1);
  });
});

describe('editing a drawing', () => {
  it('moves every anchor by the same bars and price when its body is dragged', () => {
    const moved = shifted(drawing(), { bars: 1, price: 5 }, DAILY);
    expect(moved.anchors).toEqual([at('2026-11-03', 105), at('2026-11-05', 125)]);
  });

  it('counts bars past the end when dragged beyond the last bar', () => {
    const moved = shifted(drawing(), { bars: 4, price: 0 }, DAILY);
    expect(moved.anchors[1]).toEqual({ time: '2026-11-06', price: 120, barsPast: 2 });
  });

  it('replaces one anchor when a handle is dragged', () => {
    expect(withAnchor(drawing(), 1, at('2026-11-06', 90)).anchors[1]).toEqual(at('2026-11-06', 90));
  });

  it('restyles without touching the other style fields', () => {
    expect(restyled(drawing(), { width: 3 }).style).toEqual({ ...DEFAULT_STYLE, width: 3 });
  });

  it('keeps a locked drawing when asked to delete it, and says it cannot move', () => {
    const locked = drawing({ locked: true });
    expect(withoutDrawing([locked], 'a')).toEqual([locked]);
    expect(withoutDrawing([drawing()], 'a')).toEqual([]);
    expect(canMove(locked)).toBe(false);
  });

  it('changes only the drawing with the id', () => {
    const other = drawing({ id: 'b' });
    const [first, second] = withChanged([drawing(), other], 'a', (each) => ({
      ...each,
      hidden: true,
    }));
    expect(first?.hidden).toBe(true);
    expect(second).toBe(other);
  });
});

describe('the scene', () => {
  it('places each drawing by its anchors and gives its handles', () => {
    const [item] = scene([drawing()], AXIS, PANE);
    expect(item?.handles.map(({ bar, price, x, y }) => ({ bar, price, x, y }))).toEqual([
      { bar: 0, price: 100, x: 0, y: 200 },
      { bar: 2, price: 120, x: 20, y: 180 },
    ]);
    expect(item?.shapes).toHaveLength(1);
  });

  it('leaves out a hidden drawing, one of an unknown tool, and one dated before the first bar', () => {
    const early = drawing({ id: 'early', anchors: [at('2026-10-01', 100), at('2026-11-04', 120)] });
    const unknown = drawing({ id: 'unknown', tool: 'gann-fan' });
    expect(scene([drawing({ hidden: true }), unknown, early], AXIS, PANE)).toEqual([]);
  });

  it('places a daily drawing on the bar holding its date on a longer timeframe', () => {
    const weekly: SceneAxis = { times: ['2026-11-02'], anchorBy: 'time', timeframe: 'W' };
    const [item] = scene([drawing()], weekly, PANE);
    expect(item?.handles.map((handle) => handle.bar)).toEqual([0, 0]);
  });
});
