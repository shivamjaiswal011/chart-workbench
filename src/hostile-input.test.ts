import { describe, expect, it, vi } from 'vitest';
import { onBarsOnly } from './chart/on-bars-only';
import { shownAtStart } from './chart/chart-view';
import type { Bar, ChartInput, Indicator } from './host-contract';
import { assertChartInput, ChartInputError } from './validate-chart-input';

const bar = (time: string): Bar => ({ time, open: 1, high: 2, low: 0.5, close: 1.5, volume: 10 });
const daily = (bars: unknown[]) => ({ id: 'D', label: 'Daily', bars: bars as Bar[] });
const inputOf = (change: object) =>
  ({ timeframes: [daily([bar('2026-11-02')])], indicators: [], ...change }) as ChartInput;

describe('a hostile chart input is refused by name, never by a crash', () => {
  it('names a bar that is null', () => {
    const input = inputOf({ timeframes: [daily([bar('2026-11-02'), null])] });
    expect(() => assertChartInput(input)).toThrow(ChartInputError);
  });

  it('names a timeframe whose bars are missing', () => {
    const input = inputOf({ timeframes: [{ id: 'D', label: 'Daily' }] });
    expect(() => assertChartInput(input)).toThrow(ChartInputError);
  });

  it('names an input that is missing altogether', () => {
    expect(() => assertChartInput(undefined as unknown as ChartInput)).toThrow(ChartInputError);
  });

  it('names an indicator with no plots field', () => {
    const indicator = { id: 'x', name: 'X', family: 'F', placement: 'pane', shownAtStart: true };
    expect(() => assertChartInput(inputOf({ indicators: [indicator] }))).toThrow(ChartInputError);
  });

  it("names a plot whose points are out of order, which the engine can't draw", () => {
    const points = [
      { time: '2026-11-03', value: 1 },
      { time: '2026-11-02', value: 2 },
    ];
    const plots = { D: [{ kind: 'line', name: '', colour: 'blue', points }] };
    const indicator = { id: 'x', name: 'X', family: 'F', placement: 'pane', plots };
    expect(() => assertChartInput(inputOf({ indicators: [indicator] }))).toThrow(ChartInputError);
  });

  it('names a plot of a kind the library does not know', () => {
    const indicator = {
      id: 'x',
      name: 'X',
      family: 'F',
      placement: 'pane',
      plots: { D: [{ kind: 'area' }] },
    };
    expect(() => assertChartInput(inputOf({ indicators: [indicator] }))).toThrow(ChartInputError);
  });
});

describe('edges that must not crash', () => {
  it('shows no indicators for a timeframe none has plots for', () => {
    const indicator: Indicator = {
      id: 'x',
      name: 'X',
      family: 'F',
      placement: 'pane',
      shownAtStart: true,
      plots: {},
    };
    expect(shownAtStart([indicator], { id: 'W', label: 'Weekly', bars: [] })).toEqual([]);
  });
});

describe('a plot is drawn only where the timeframe has bars', () => {
  it('names a pane indicator whose plots are only dots, which have no line to sit on', () => {
    const dots = { kind: 'dots', marks: [{ time: '2026-11-02', side: 'on', text: 'x' }] };
    const indicator = { id: 'x', name: 'X', family: 'F', placement: 'pane', plots: { D: [dots] } };
    expect(() => assertChartInput(inputOf({ indicators: [indicator] }))).toThrow(
      'indicators[0].plots.D must hold a line, histogram or strip',
    );
  });

  it('lets dots stand alone on the price, where the bars carry them', () => {
    const dots = { kind: 'dots', marks: [{ time: '2026-11-02', side: 'on', text: 'x' }] };
    const indicator = { id: 'x', name: 'X', family: 'F', placement: 'price', plots: { D: [dots] } };
    expect(() => assertChartInput(inputOf({ indicators: [indicator] }))).not.toThrow();
  });
});

describe('points at times with no bar', () => {
  it('are dropped with one warning, so the engine opens no gap for them', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const points = [
      { time: '2026-11-02', value: 1 },
      { time: '2027-06-01', value: 2 },
    ];
    const kept = onBarsOnly(
      { kind: 'line', name: '', colour: 'blue', points },
      new Set(['2026-11-02']),
    );
    expect(kept).toMatchObject({ points: [{ time: '2026-11-02', value: 1 }] });
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('leaves a plot whole, without a warning, when every point has its bar', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const marks = [{ time: '2026-11-02', side: 'on' as const, text: 'x' }];
    expect(onBarsOnly({ kind: 'dots', marks }, new Set(['2026-11-02']))).toEqual({
      kind: 'dots',
      marks,
    });
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
