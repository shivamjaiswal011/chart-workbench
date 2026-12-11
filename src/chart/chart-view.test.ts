import { describe, expect, it } from 'vitest';
import type { Bar } from '../host-contract';
import { legendRows, type ChartState } from './chart-view';

const bar = (volume: number): Bar => ({ time: 1, open: 1, high: 2, low: 1, close: 2, volume });
const state = (bars: Bar[]): ChartState => ({
  timeframe: { id: '5m', label: '5 minutes', bars },
  entries: [],
  timeLabels: 'clock',
  shape: 'candles',
});

describe('the legends of a chart', () => {
  it('are one for the price and one for volume', () => {
    expect(legendRows(state([bar(0), bar(1200)]), bar(1200), null)).toHaveLength(2);
  });

  it('have no volume row when no bar of the timeframe traded', () => {
    expect(legendRows(state([bar(0), bar(0)]), bar(0), null)).toHaveLength(1);
  });
});
