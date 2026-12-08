import { describe, expect, it } from 'vitest';
import { formatTimeLabel } from './format-values';

/** 2 Dec 2026 10:50 as a host sends it: the epoch second of 10:50 UTC (timeframes.md, intraday bars). */
const TEN_FIFTY = Date.UTC(2026, 11, 2, 10, 50) / 1000;

describe('a bar time in the legend', () => {
  it('reads a date as its day', () => {
    expect(formatTimeLabel('2026-11-12', 'dates')).toBe('12 Nov 2026');
  });

  it('reads an intraday time with its clock, on the 24-hour clock', () => {
    expect(formatTimeLabel(TEN_FIFTY, 'clock')).toBe('2 Dec 2026, 10:50');
    expect(formatTimeLabel(TEN_FIFTY + 4 * 3600, 'clock')).toBe('2 Dec 2026, 14:50');
  });

  it('reads midnight as 00:00, not 24:00', () => {
    expect(formatTimeLabel(Date.UTC(2026, 11, 2) / 1000, 'clock')).toBe('2 Dec 2026, 00:00');
  });

  it('reads a bar number where dates are hidden', () => {
    expect(formatTimeLabel(12, 'barNumbers')).toBe('Bar 12');
  });

  it('prints a time it cannot read as it was given', () => {
    expect(formatTimeLabel('soon', 'clock')).toBe('soon');
  });
});
