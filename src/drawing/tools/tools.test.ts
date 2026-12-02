import { describe, expect, it } from 'vitest';
import type { BandShape, LabelShape, LineShape, Shape } from '../shapes';
import { PARALLEL_CHANNEL, RECTANGLE } from './areas';
import { FIBONACCI_RETRACEMENT, RETRACEMENT_RATIOS } from './fibonacci';
import { HORIZONTAL_LINE, HORIZONTAL_RAY, RAY, TREND_LINE, VERTICAL_LINE } from './lines';
import { MEASURE, measuredPrice, measuredSpan } from './measure';
import { placedAt, placementOf, TEST_PANE } from './placement-fixture';
import { levelSummary, POSITION, positionSummary, withDefaultTarget } from './position';
import { findTool, TOOLS } from './registry';
import { TEXT_NOTE } from './text-note';

const linesOf = (shapes: Shape[]) =>
  shapes.filter((shape): shape is LineShape => shape.kind === 'line');
const bandsOf = (shapes: Shape[]) =>
  shapes.filter((shape): shape is BandShape => shape.kind === 'band');
const labelsOf = (shapes: Shape[]) =>
  shapes.filter((shape): shape is LabelShape => shape.kind === 'label');

describe('line tools', () => {
  it('keeps a trend line between its two anchors, as TradingView does', () => {
    const [trend] = linesOf(TREND_LINE.shapes(placementOf(placedAt(10, 100), placedAt(20, 120))));
    expect(trend).toMatchObject({ from: { x: 100, y: 200 }, to: { x: 200, y: 180 } });
  });

  it('extends a ray from its earlier anchor to the right edge, whichever was clicked first', () => {
    const [ray] = linesOf(RAY.shapes(placementOf(placedAt(20, 120), placedAt(10, 100))));
    expect(ray?.from).toEqual({ x: 100, y: 200 });
    expect(ray?.to).toEqual({ x: 400, y: 140 });
  });

  it('refuses a ray on one bar and a trend line on one point', () => {
    expect(RAY.accepts([placedAt(10, 100), placedAt(10, 120)])).toBe(false);
    expect(TREND_LINE.accepts([placedAt(10, 100), placedAt(10, 100)])).toBe(false);
    expect(TREND_LINE.accepts([placedAt(10, 100), placedAt(10, 120)])).toBe(true);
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

  it("draws a dashed line midway between a channel's sides", () => {
    const anchors = [placedAt(10, 100), placedAt(20, 120), placedAt(15, 140)];
    const midline = linesOf(PARALLEL_CHANNEL.shapes(placementOf(...anchors))).at(-1);
    expect(midline).toMatchObject({ alwaysDashed: true, from: { x: 100, y: 185 } });
  });
});

describe('Fibonacci retracement', () => {
  const shapes = FIBONACCI_RETRACEMENT.shapes(placementOf(placedAt(10, 100), placedAt(20, 200)));
  const levels = linesOf(shapes).filter((each) => !each.alwaysDashed);

  it('draws one labelled level per ratio, across the span of the move', () => {
    expect(levels).toHaveLength(RETRACEMENT_RATIOS.length);
    expect(labelsOf(shapes).map((level) => level.text)).toContain('0.5 (150.00)');
    expect(levels[0]).toMatchObject({ from: { x: 100 }, to: { x: 200 } });
  });

  it("puts 0 at the move's end and 1 at its start, and joins the two with a dashed line", () => {
    expect(levels[0]?.from.y).toBe(TEST_PANE.yOfPrice(200));
    expect(levels.at(-1)?.from.y).toBe(TEST_PANE.yOfPrice(100));
    expect(linesOf(shapes).filter((each) => each.alwaysDashed)).toHaveLength(1);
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
    expect(positionSummary(100, 98, 104)).toBe('Long · 2.0R');
  });

  it('reads short when the stop is above the entry', () => {
    expect(positionSummary(100, 105, 90)).toBe('Short · 2.0R');
  });

  it('reads a negative reward to risk when the target is on the stop side', () => {
    expect(positionSummary(100, 98, 99)).toBe('Long · −0.5R');
  });

  it('gives the target and the stop each its price and its distance from the entry', () => {
    expect(levelSummary('Target', 104, 100)).toBe('Target 104.00 (+4.0%)');
    expect(levelSummary('Stop', 98, 100)).toBe('Stop 98.00 (−2.0%)');
  });

  it('paints a loss band to the stop and a profit band to the target, each with its label', () => {
    const anchors = [placedAt(10, 100), placedAt(20, 98), placedAt(20, 104)];
    const shapes = POSITION.shapes(placementOf(...anchors));
    const [loss, profit] = bandsOf(shapes);
    expect(loss).toMatchObject({
      tone: 'down',
      corners: expect.arrayContaining([{ x: 200, y: 202 }]),
    });
    expect(profit).toMatchObject({
      tone: 'up',
      corners: expect.arrayContaining([{ x: 200, y: 196 }]),
    });
    expect(labelsOf(shapes).map((each) => each.text)).toEqual([
      'Long · 2.0R',
      'Target 104.00 (+4.0%)',
      'Stop 98.00 (−2.0%)',
    ]);
  });
});

describe('measure', () => {
  const dated = (bar: number, price: number, time: string) => ({ ...placedAt(bar, price), time });

  it('reads the price change with its percent, and the bars and days between', () => {
    const [from, to] = [dated(10, 100, '2026-11-02'), dated(15, 110, '2026-11-09')];
    expect(measuredPrice(from, to)).toBe('+10.00 (+10.0%)');
    expect(measuredSpan(from, to)).toBe('5 bars, 7 days');
    expect(measuredPrice(to, from)).toBe('−10.00 (−9.1%)');
  });

  it('leaves the percent out from a price of zero, and the days out where bars have no dates', () => {
    expect(measuredPrice(placedAt(10, 0), placedAt(12, 5))).toBe('+5.00');
    expect(measuredSpan(placedAt(10, 100), placedAt(11, 95))).toBe('1 bar');
    expect(measuredSpan({ ...placedAt(1, 100), time: 1 }, { ...placedAt(4, 95), time: 4 })).toBe(
      '3 bars',
    );
  });

  it('is a box between its corners with an arrow for the price move and one for the time', () => {
    const shapes = MEASURE.shapes(placementOf(placedAt(10, 100), placedAt(20, 150)));
    expect(bandsOf(shapes)[0]).toMatchObject({
      tone: 'up',
      corners: expect.arrayContaining([
        { x: 100, y: 200 },
        { x: 200, y: 150 },
      ]),
    });
    const [priceArrow, , , timeArrow] = linesOf(shapes);
    expect(priceArrow).toMatchObject({ from: { x: 150, y: 200 }, to: { x: 150, y: 150 } });
    expect(timeArrow).toMatchObject({ from: { x: 100, y: 175 }, to: { x: 200, y: 175 } });
  });

  it('puts its words above the box for a rise and below it for a fall, in that colour', () => {
    const rise = labelsOf(MEASURE.shapes(placementOf(placedAt(10, 100), placedAt(20, 150))));
    const fall = labelsOf(MEASURE.shapes(placementOf(placedAt(10, 150), placedAt(20, 100))));
    expect(rise.every((each) => each.at.y < 150 && each.tone === 'up')).toBe(true);
    expect(fall.every((each) => each.at.y > 200 && each.tone === 'down')).toBe(true);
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
