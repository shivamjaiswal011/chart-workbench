import { describe, expect, it } from 'vitest';
import type { Bar, Indicator, Plot } from '../host-contract';
import { formatCompact, formatTimeLabel, formatValue } from '../format-values';
import { indicatorRow, priceHeadline, volumeRow } from './legend-model';

const BAR: Bar = {
  time: '2026-11-12',
  open: 1398,
  high: 1420,
  low: 1391,
  close: 1415,
  volume: 8_200_000,
};
const textOf = (row: { text: string }[]) => row.map((piece) => piece.text).join(' | ');
const indicator = (name: string): Indicator => ({
  id: name,
  name,
  family: 'Test',
  placement: 'pane',
  plots: {},
});

describe('values in words', () => {
  it('shortens large counts and keeps small ones whole', () => {
    expect(formatCompact(8_200_000)).toBe('8.20M');
    expect(formatCompact(640)).toBe('640');
    expect(formatCompact(-12_500)).toBe('−12.50K');
  });

  it('prints a percent with its sign, and a number with separators', () => {
    expect(formatValue(0.12, 'percent')).toBe('+12.0%');
    expect(formatValue(-0.034, 'percent')).toBe('−3.4%');
    expect(formatValue(39.4)).toBe('39.40');
    expect(formatValue(1412.5)).toBe('1,412.50');
    expect(formatValue(8_200_000, 'compact')).toBe('8.20M');
  });

  it('labels a date, a bar number, and leaves an unreadable time as given', () => {
    expect(formatTimeLabel('2026-11-12', 'dates')).toBe('12 Nov 2026');
    expect(formatTimeLabel(12, 'barNumbers')).toBe('Bar 12');
    expect(formatTimeLabel('soon', 'dates')).toBe('soon');
  });
});

describe('the price headline', () => {
  it('reads the price at the cursor, then the bar', () => {
    const row = priceHeadline({ bar: BAR, cursorPrice: 1412.5, timeLabels: 'dates' });
    expect(textOf(row)).toBe(
      '12 Nov 2026 · 1,412.50 | O 1,398.00 H 1,420.00 L 1,391.00 C 1,415.00',
    );
  });

  it("reads the bar's close when the cursor is on another pane", () => {
    const [headline] = priceHeadline({ bar: BAR, cursorPrice: null, timeLabels: 'dates' });
    expect(headline?.text).toBe('12 Nov 2026 · 1,415.00');
  });
});

describe('the volume row', () => {
  it("gives each part as its share of the bar's volume", () => {
    const withDelivered = { ...BAR, volumeParts: [{ label: 'Delivered', value: 4_428_000 }] };
    expect(textOf(volumeRow(withDelivered))).toBe('Volume | 8.20M | Delivered 54%');
  });

  it('leaves the shares out on a bar with no volume', () => {
    const idle = { ...BAR, volume: 0, volumeParts: [{ label: 'Delivered', value: 0 }] };
    expect(textOf(volumeRow(idle))).toBe('Volume | 0');
  });
});

describe('an indicator row', () => {
  const fii: Plot = {
    kind: 'line',
    name: 'FII',
    colour: 'blue',
    points: [{ time: '2026-11-12', value: 39.4 }],
  };

  it('names each line with its value at the time', () => {
    const row = indicatorRow(indicator('FII and DII'), [fii], '2026-11-12');
    expect(textOf(row)).toBe('FII and DII | FII | 39.40');
    expect(row[1]?.dotColour).toBe('blue');
  });

  it('puts the dot before the value when the line has no name', () => {
    const row = indicatorRow(indicator('50-session average'), [{ ...fii, name: '' }], '2026-11-12');
    expect(row[1]).toMatchObject({ text: '39.40', dotColour: 'blue' });
  });

  it('draws a quiet line without reading it out', () => {
    const band: Plot = { ...fii, name: '', quiet: true };
    expect(textOf(indicatorRow(indicator('Delivery'), [band], '2026-11-12'))).toBe('Delivery');
  });

  it('shows only its name at a gap or a time it has no point for', () => {
    const gap: Plot = { ...fii, points: [{ time: '2026-11-12' }] };
    expect(textOf(indicatorRow(indicator('FII and DII'), [gap], '2026-11-12'))).toBe('FII and DII');
    expect(textOf(indicatorRow(indicator('FII and DII'), [fii], '2026-11-13'))).toBe('FII and DII');
  });

  it("reads a strip's colour as its key's words", () => {
    const key = [{ colour: 'green', label: 'Long build-up' }];
    const strip: Plot = {
      kind: 'strip',
      key,
      points: [{ time: '2026-11-12', value: 1, colour: 'green' }],
    };
    expect(textOf(indicatorRow(indicator('OI quadrant'), [strip], '2026-11-12'))).toBe(
      'OI quadrant | Long build-up',
    );
  });

  it("shows a dot's words on its bar only, and never a guide", () => {
    const dots: Plot = {
      kind: 'dots',
      marks: [
        { time: '2026-11-12', side: 'below', text: 'Reversal day at a low', colour: 'green' },
      ],
    };
    const guide: Plot = { kind: 'guide', value: 0, colour: 'grey' };
    expect(textOf(indicatorRow(indicator('Reversal days'), [dots, guide], '2026-11-12'))).toBe(
      'Reversal days | Reversal day at a low',
    );
    expect(textOf(indicatorRow(indicator('Reversal days'), [dots, guide], '2026-11-13'))).toBe(
      'Reversal days',
    );
  });
});
