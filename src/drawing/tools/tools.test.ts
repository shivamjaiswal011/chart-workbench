import { describe, expect, it } from 'vitest';
import type { BandShape, LabelShape, LineShape, Shape } from '../shapes';
import { PARALLEL_CHANNEL, RECTANGLE } from './areas';
import { FIBONACCI_RETRACEMENT, RETRACEMENT_RATIOS } from './fibonacci';
import { HORIZONTAL_LINE, HORIZONTAL_RAY, SEGMENT, TREND_LINE, VERTICAL_LINE } from './lines';
import { measureSummary, MEASURE } from './measure';
import { placedAt, placementOf, TEST_PANE } from './placement-fixture';
import { POSITION, positionSummary, withDefaultTarget } from './position';
import { findTool, TOOLS } from './registry';
import { TEXT_NOTE } from './text-note';

const linesOf = (shapes: Shape[]) =>
  shapes.filter((shape): shape is LineShape => shape.kind === 'line');
const bandsOf = (shapes: Shape[]) =>
  shapes.filter((shape): shape is BandShape => shape.kind === 'band');
const labelsOf = (shapes: Shape[]) =>
  shapes.filter((shape): shape is LabelShape => shape.kind === 'label');

describe('line tools', () => {
  it('extends a trend line from its earlier anchor to the right edge, whichever was clicked first', () => {
    const [ray] = linesOf(TREND_LINE.shapes(placementOf(placedAt(20, 120), placedAt(10, 100))));
    expect(ray?.from).toEqual({ x: 100, y: 200 });
    expect(ray?.to).toEqual({ x: 400, y: 140 });
  });

  it('refuses a trend line on one bar and a segment on one point', () => {
    expect(TREND_LINE.accepts([placedAt(10, 100), placedAt(10, 120)])).toBe(false);
    expect(SEGMENT.accepts([placedAt(10, 100), placedAt(10, 100)])).toBe(false);
    expect(SEGMENT.accepts([placedAt(10, 100), placedAt(10, 120)])).toBe(true);
  });

  it('keeps a segment between its two anchors', () => {
    const [segment] = linesOf(SEGMENT.shapes(placementOf(placedAt(10, 100), placedAt(20, 120))));
    expect(segment?.to).toEqual({ x: 200, y: 180 });
  });

  it('draws a horizontal line across the pane with its price', () => {
    const shapes = HORIZONTAL_LINE.shapes(placementOf(placedAt(10, 100)));
    expect(linesOf(shapes)[0]).toMatchObject({ from: { x: 0, y: 200 }, to: { x: 400, y: 200 } });
    expect(labelsOf(shapes)[0]?.text).toBe('100.00');
  });

  it('starts a horizontal ray at its anchor', () => {
    const [ray] = linesOf(HORIZONTAL_RAY.shapes(placementOf(placedAt(10, 100))));
    expect(ray).toMatchObject({ from: { x: 100, y: 200 }, to: { x: 400, y: 200 } });
  });

  it('draws a vertical line down the whole pane', () => {
    const [vertical] = linesOf(VERTICAL_LINE.shapes(placementOf(placedAt(10, 100))));
    expect(vertical).toMatchObject({ from: { x: 100, y: 0 }, to: { x: 100, y: TEST_PANE.height } });
  });
});

describe('area tools', () => {
  it('boxes a rectangle between opposite corners, and refuses one with no height', () => {
    const [box] = bandsOf(RECTANGLE.shapes(placementOf(placedAt(10, 100), placedAt(20, 150))));
    expect(box?.corners).toEqual([
      { x: 100, y: 200 },
      { x: 200, y: 200 },
      { x: 200, y: 150 },
      { x: 100, y: 150 },
    ]);
    expect(RECTANGLE.accepts([placedAt(10, 100), placedAt(20, 100)])).toBe(false);
  });

  it("runs a channel's second side parallel to the first, through the third anchor", () => {
    const anchors = [placedAt(10, 100), placedAt(20, 120), placedAt(15, 140)];
    const [base, parallel] = linesOf(PARALLEL_CHANNEL.shapes(placementOf(...anchors)));
    const slopeOf = (side: LineShape) => (side.to.y - side.from.y) / (side.to.x - side.from.x);
    expect(slopeOf(parallel as LineShape)).toBe(slopeOf(base as LineShape));
    expect(parallel?.from).toEqual({ x: 100, y: 170 });
  });
});

describe('Fibonacci retracement', () => {
  const shapes = FIBONACCI_RETRACEMENT.shapes(placementOf(placedAt(10, 100), placedAt(20, 200)));

  it('draws one labelled level per ratio', () => {
    expect(linesOf(shapes)).toHaveLength(RETRACEMENT_RATIOS.length);
    expect(labelsOf(shapes).map((level) => level.text)).toContain('0.5 · 150.00');
  });

  it("puts 0 at the move's end and 1 at its start", () => {
    const levels = linesOf(shapes);
    expect(levels[0]?.from.y).toBe(TEST_PANE.yOfPrice(200));
    expect(levels.at(-1)?.from.y).toBe(TEST_PANE.yOfPrice(100));
  });

  it('refuses a move with no height', () => {
    expect(FIBONACCI_RETRACEMENT.accepts([placedAt(10, 100), placedAt(20, 100)])).toBe(false);
  });
});

describe('position', () => {
  const entry = { time: '2026-11-02', price: 100, barsPast: 0 };

  it('starts long with a target twice the stop distance above the entry', () => {
    const [, , target] = withDefaultTarget([entry, { ...entry, time: '2026-11-20', price: 98 }]);
    expect(target).toEqual({ time: '2026-11-20', price: 104, barsPast: 0 });
    expect(positionSummary(100, 98, 104)).toBe('Long · 2.0R · target +4.0% · stop −2.0%');
  });

  it('reads short when the stop is above the entry', () => {
    expect(positionSummary(100, 105, 90)).toBe('Short · 2.0R · target −10.0% · stop +5.0%');
  });

  it('reads a negative reward to risk when the target is on the stop side', () => {
    expect(positionSummary(100, 98, 99)).toContain('−0.5R');
  });

  it('paints a loss band to the stop and a profit band to the target', () => {
    const anchors = [placedAt(10, 100), placedAt(20, 98), placedAt(20, 104)];
    const [loss, profit] = bandsOf(POSITION.shapes(placementOf(...anchors)));
    expect(loss).toMatchObject({
      tone: 'down',
      corners: expect.arrayContaining([{ x: 200, y: 202 }]),
    });
    expect(profit).toMatchObject({
      tone: 'up',
      corners: expect.arrayContaining([{ x: 200, y: 196 }]),
    });
  });
});

describe('measure', () => {
  it('reads the change, its percent and the bars between', () => {
    expect(measureSummary(placedAt(10, 100), placedAt(15, 110))).toBe('+10.00 (+10.0%) · 5 bars');
    expect(measureSummary(placedAt(10, 100), placedAt(9, 95))).toBe('−5.00 (−5.0%) · 1 bar');
  });

  it('leaves the percent out when measured from a price of zero', () => {
    expect(measureSummary(placedAt(10, 0), placedAt(12, 5))).toBe('+5.00 · 2 bars');
  });

  it('is dashed, and in the down colour for a fall', () => {
    const [move] = linesOf(MEASURE.shapes(placementOf(placedAt(10, 100), placedAt(15, 90))));
    expect(move).toMatchObject({ tone: 'down', alwaysDashed: true });
  });
});

describe('text note and registry', () => {
  it("shows the drawing's text at its anchor", () => {
    const shapes = TEXT_NOTE.shapes({ ...placementOf(placedAt(10, 100)), text: 'spring' });
    expect(labelsOf(shapes)[0]).toMatchObject({ text: 'spring', at: { x: 100, y: 200 } });
  });

  it('lists eleven tools with unique ids, each found by its id', () => {
    expect(new Set(TOOLS.map((tool) => tool.id)).size).toBe(11);
    expect(findTool('measure')).toBe(MEASURE);
    expect(findTool('gann-fan')).toBeUndefined();
  });
});
