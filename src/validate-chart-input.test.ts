import { describe, expect, it } from 'vitest';
import type { Bar, ChartInput } from './host-contract';
import { assertChartInput, ChartInputError } from './validate-chart-input';

const bar = (time: string): Bar => ({ time, open: 1, high: 2, low: 0.5, close: 1.5, volume: 10 });

function inputWith(change: Partial<ChartInput>): ChartInput {
  const daily = { id: 'D', label: 'Daily', bars: [bar('2026-11-02'), bar('2026-11-03')] };
  return { timeframes: [daily], indicators: [], ...change };
}

describe('a chart input', () => {
  it('stands when its bars are whole and in order', () => {
    expect(() => assertChartInput(inputWith({}))).not.toThrow();
  });

  it('is refused with no timeframes', () => {
    expect(() => assertChartInput(inputWith({ timeframes: [] }))).toThrow('timeframes must hold');
  });

  it('is refused for a bar missing a number, naming the bar and the field', () => {
    const broken = { ...bar('2026-11-03'), close: Number.NaN };
    const timeframes = [{ id: 'D', label: 'Daily', bars: [bar('2026-11-02'), broken] }];
    expect(() => assertChartInput(inputWith({ timeframes }))).toThrow(
      'timeframes[0].bars[1].close must be a number',
    );
  });

  it('is refused for bars out of order or sharing a time', () => {
    const timeframes = [{ id: 'D', label: 'Daily', bars: [bar('2026-11-03'), bar('2026-11-03')] }];
    expect(() => assertChartInput(inputWith({ timeframes }))).toThrow(ChartInputError);
  });

  it('is refused for two indicators with one id', () => {
    const indicator = {
      id: 'delivery',
      name: 'Delivery',
      family: 'Delivery',
      placement: 'pane' as const,
      plots: {},
    };
    expect(() => assertChartInput(inputWith({ indicators: [indicator, indicator] }))).toThrow(
      'indicators has two entries with the id "delivery"',
    );
  });
});
