import { describe, expect, it, vi } from 'vitest';
import { onBarsOnly } from './chart/on-bars-only';
import type { Bar, ChartInput } from './host-contract';
import type { Host } from './host-contract';
import { assertChartInput, ChartInputError } from './validate-chart-input';
import { assertHostKind } from './validate-host';

const bar = (time: string): Bar => ({ time, open: 1, high: 2, low: 0.5, close: 1.5, volume: 10 });
const daily = (bars: unknown[]) => ({ id: 'D', label: 'Daily', bars: bars as Bar[] });
const inputOf = (change: object) =>
  ({ timeframes: [daily([bar('2026-11-02')])], indicators: [], ...change }) as ChartInput;

describe('a hostile chart input is refused by name, never by a crash', () => {
  it('names a bar whose volume width is not a share above 0 and at most 1', () => {
    for (const volumeWidth of [0, -0.2, 1.5, Number.NaN, 'wide']) {
      const input = inputOf({ timeframes: [daily([{ ...bar('2026-11-02'), volumeWidth }])] });
      expect(() => assertChartInput(input)).toThrow('volumeWidth');
    }
  });

  it('names a timeframe that opens on no bars or part of one', () => {
    for (const opensOn of [0, -5, 2.5, 'all']) {
      const input = inputOf({ timeframes: [{ ...daily([bar('2026-11-02')]), opensOn }] });
      expect(() => assertChartInput(input)).toThrow('opensOn');
    }
  });

  it('names a histogram whose base is not a number', () => {
    const points = [{ time: '2026-11-02', value: 1 }];
    const plots = { D: [{ kind: 'histogram', name: '', points, base: 'one' }] };
    const indicator = { id: 'x', name: 'X', family: 'F', placement: 'pane', plots };
    expect(() => assertChartInput(inputOf({ indicators: [indicator] }))).toThrow('base');
  });

  it("names a dot whose label isn't text", () => {
    const marks = [{ time: '2026-11-02', side: 'below', text: 'Results', label: 7 }];
    const indicator = {
      id: 'x',
      name: 'X',
      family: 'F',
      placement: 'price',
      plots: { D: [{ kind: 'dots', marks }] },
    };
    expect(() => assertChartInput(inputOf({ indicators: [indicator] }))).toThrow('label');
  });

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

describe('a host is one kind or the other', () => {
  const catalogue = {
    securities: [{ id: 'TCS', name: 'TCS' }],
    load: async () => inputOf({}),
    startWith: 'TCS',
  };
  const refused = (host: unknown) => () => assertHostKind(host as Host);

  it('stands as a chart, or as a catalogue with its list, its loader and where to start', () => {
    expect(refused({ chart: inputOf({}) })).not.toThrow();
    expect(refused(catalogue)).not.toThrow();
  });

  it('is refused when it is neither, both, or nothing', () => {
    for (const host of [{}, { ...catalogue, chart: inputOf({}) }, null]) {
      expect(refused(host)).toThrow('a host gives either');
    }
  });

  it('takes a height of fill or none, and refuses any other', () => {
    expect(refused({ ...catalogue, height: 'fill' })).not.toThrow();
    expect(refused({ ...catalogue, height: 400 })).toThrow(/height "400" is unknown/);
  });

  it('is refused as a catalogue with no securities, a repeated id, or no loader', () => {
    expect(refused({ ...catalogue, securities: [] })).toThrow('securities must hold');
    const twice = [catalogue.securities[0], catalogue.securities[0]];
    expect(refused({ ...catalogue, securities: twice })).toThrow('two entries with the id "TCS"');
    expect(refused({ ...catalogue, load: 'https://example.test' })).toThrow(
      'load must be a function',
    );
  });

  it('opens on the charts it names', () => {
    const opens = { grid: 'one', securities: ['TCS'], links: { timeframe: true, zoom: false } };
    expect(refused({ ...catalogue, opens })).not.toThrow();
  });

  it('is refused when its opening charts are an unknown grid, the wrong count, unlisted, or unswitched', () => {
    const opens = { grid: 'one', securities: ['TCS'], links: { timeframe: true, zoom: false } };
    const opening = (change: object) => refused({ ...catalogue, opens: { ...opens, ...change } });
    expect(opening({ grid: 'nine' })).toThrow('opens.grid "nine" is unknown');
    expect(opening({ grid: 'stacked' })).toThrow('opens.securities must name 2 securities');
    expect(opening({ securities: ['INFY'] })).toThrow('opens.securities "INFY" is not one of');
    expect(opening({ links: { timeframe: 'yes', zoom: false } })).toThrow('opens.links must give');
    expect(opening({ links: undefined })).toThrow('opens.links must give');
  });

  it('is refused when it starts with a security it does not list', () => {
    expect(refused({ ...catalogue, startWith: 'INFY' })).toThrow(
      'startWith "INFY" is not one of securities',
    );
  });
});

describe("an indicator's price plots are checked like its others", () => {
  it('names a price plot whose points are out of order', () => {
    const points = [
      { time: '2026-11-03', value: 1 },
      { time: '2026-11-02', value: 2 },
    ];
    const pricePlots = { D: [{ kind: 'line', name: 'call line', colour: 'blue', points }] };
    const indicator = { id: 'x', name: 'X', family: 'F', placement: 'pane', plots: {}, pricePlots };
    expect(() => assertChartInput(inputOf({ indicators: [indicator] }))).toThrow(
      'indicators[0].pricePlots.D[0].points[1].time',
    );
  });
});
