import { describe, expect, it } from 'vitest';
import type { Bar, Timeframe } from '../host-contract';
import { carriesWidths, shownShape } from './bar-shape';

const bar = (time: string, volumeWidth?: number): Bar => ({
  time,
  open: 1,
  high: 2,
  low: 0.5,
  close: 1.5,
  volume: 10,
  ...(volumeWidth === undefined ? {} : { volumeWidth }),
});
const daily = (bars: Bar[]): Timeframe => ({ id: 'D', label: 'Daily', bars });

describe('the bar shape a chart draws', () => {
  it('is volume width only where every bar carries its width', () => {
    expect(carriesWidths(daily([bar('2026-11-02', 0.4), bar('2026-11-03', 1)]))).toBe(true);
    expect(carriesWidths(daily([bar('2026-11-02', 0.4), bar('2026-11-03')]))).toBe(false);
    expect(carriesWidths(daily([]))).toBe(false);
  });

  it('falls back to candles on a timeframe without widths, and keeps the reader’s choice otherwise', () => {
    expect(shownShape('volumeWidth', daily([bar('2026-11-02')]))).toBe('candles');
    expect(shownShape('volumeWidth', daily([bar('2026-11-02', 0.5)]))).toBe('volumeWidth');
    expect(shownShape('candles', daily([bar('2026-11-02', 0.5)]))).toBe('candles');
  });
});
