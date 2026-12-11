import { describe, expect, it } from 'vitest';
import type { ChartContent } from './chart-engine';
import { paneHeights, paneTops, totalHeight } from './pane-layout';

const content = (volumeHeight: number): ChartContent => ({
  bars: [],
  priceHeight: 300,
  volumeHeight,
  pricePlots: [],
  panes: [{ height: 100, plots: [] }],
  barShape: 'candles',
});

describe('the panes of a chart', () => {
  it('are price, volume, then the indicator panes', () => {
    expect(paneHeights(content(90))).toEqual([300, 90, 100]);
    expect(paneTops(content(90))).toEqual([0, 301, 392]);
  });

  it('leave volume out when no bar traded, so the next pane sits under the price', () => {
    expect(paneHeights(content(0))).toEqual([300, 100]);
    expect(paneTops(content(0))).toEqual([0, 301]);
    expect(totalHeight(content(90)) - totalHeight(content(0))).toBe(91);
  });
});
