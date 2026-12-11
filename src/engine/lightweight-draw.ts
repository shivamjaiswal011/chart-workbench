import {
  AreaSeries,
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  LineSeries,
} from 'lightweight-charts';
import type { IChartApi, ISeriesApi, SeriesType, Time as EngineTime } from 'lightweight-charts';
import type { Time } from '../drawing/model';
import type { Bar, Plot, PlotPoint, TimeLabels } from '../host-contract';
import {
  FIRST_INDICATOR_PANE,
  PRICE_PANE,
  VOLUME_PANE,
  type ChartContent,
  type EngineTheme,
} from './chart-engine';
import { engineMarkers } from './markers';
import { VolumeWidthView } from './volume-width-series';
import { openingRange } from './view-edges';
import { paneHeights, showsVolume, totalHeight } from './pane-layout';
import {
  candleOptions,
  CLEAR_CANDLES,
  chartOptions,
  guideOptions,
  histogramOptions,
  LEGEND_MARGINS,
  lineOptions,
  SPAN_MARGINS,
  SPAN_VALUE,
  valueScale,
  spanOptions,
  STRIP_MARGINS,
  stripOptions,
} from './series-options';

// Content drawn onto Lightweight Charts v5: one chart, a pane per reading.

export type Series = ISeriesApi<SeriesType>;

/** What the engine is created with: where it draws and how it looks. */
export interface EngineSetup {
  container: HTMLElement;
  theme: EngineTheme;
  timeLabels: TimeLabels;
}

/** One chart being drawn: the vendor's chart, its candles, and each pane's first value series. */
export interface Drawn {
  chart: IChartApi;
  candles: Series;
  /** Pane index -> the series a pane's dots sit on. */
  markerSeries: Map<number, Series>;
  bars: Bar[];
  theme: EngineTheme;
}

// Value series first: a pane's dots need the line they sit on, and its scale takes the first series' format.
const DRAW_ORDER = {
  span: 0,
  line: 0,
  histogram: 0,
  strip: 0,
  guide: 1,
  dots: 2,
  arrows: 2,
} as const;
const STRIP_VALUE = 1;
const BOTTOM_ORDER = 0; // painted first, under the candles

export const engineTime = (time: Time) => time as EngineTime;
/** A bar that closed at or above its open. */
const isUpBar = (bar: Bar) => bar.close >= bar.open;

function valuePoints(points: PlotPoint[]) {
  return points.map(({ time, value, colour }) =>
    value === undefined
      ? { time: engineTime(time) }
      : { time: engineTime(time), value, color: colour },
  );
}

function addCandles(drawn: Omit<Drawn, 'candles'>): Series {
  const candles = drawn.chart.addSeries(CandlestickSeries, candleOptions(drawn.theme), PRICE_PANE);
  candles.setData(drawn.bars.map((bar) => ({ ...bar, time: engineTime(bar.time) })));
  return candles;
}

/** The bars as volume-width boxes over the candles, which are drawn clear (ADR-0006). */
function addVolumeWidths(drawn: Drawn): void {
  const { chart, bars, theme, candles } = drawn;
  candles.applyOptions(CLEAR_CANDLES);
  const boxes = chart.addCustomSeries(new VolumeWidthView(), valueScale(), PRICE_PANE);
  const colourOf = (bar: Bar) => (isUpBar(bar) ? theme.up : theme.down);
  boxes.setData(
    bars.map((bar) => ({
      time: engineTime(bar.time),
      open: bar.open,
      high: bar.high,
      low: bar.low,
      close: bar.close,
      share: bar.volumeWidth ?? 1,
      fill: colourOf(bar),
      // The engine reads `color` for the last-price label, as the candles' own label is.
      color: colourOf(bar),
    })),
  );
}

function addVolume(drawn: Drawn): void {
  const { chart, bars, theme } = drawn;
  const volume = chart.addSeries(HistogramSeries, histogramOptions('compact'), VOLUME_PANE);
  volume.priceScale().applyOptions(LEGEND_MARGINS);
  const tint = (bar: Bar) => (isUpBar(bar) ? theme.upVolume : theme.downVolume);
  volume.setData(
    bars.map((bar) => ({ time: engineTime(bar.time), value: bar.volume, color: tint(bar) })),
  );
  drawn.markerSeries.set(VOLUME_PANE, volume);
  const partCount = Math.max(0, ...bars.map((bar) => bar.volumeParts?.length ?? 0));
  for (let part = 0; part < partCount; part++) addVolumePart(drawn, part);
}

/** A part drawn inside the volume bar on the same scale, in the solid colour. */
function addVolumePart(drawn: Drawn, part: number): void {
  const { chart, bars, theme } = drawn;
  const series = chart.addSeries(HistogramSeries, histogramOptions('compact'), VOLUME_PANE);
  const solid = (bar: Bar) => (isUpBar(bar) ? theme.up : theme.down);
  const points = bars.map((bar) => {
    const value = bar.volumeParts?.[part]?.value;
    return value === undefined
      ? { time: engineTime(bar.time) }
      : { time: engineTime(bar.time), value, color: solid(bar) };
  });
  series.setData(points);
}

function addMarks(
  drawn: Drawn,
  pane: number,
  plot: Extract<Plot, { kind: 'dots' | 'arrows' }>,
): void {
  // A pane's dots sit on its first value series; the input check guarantees there is one.
  const series = pane === PRICE_PANE ? drawn.candles : drawn.markerSeries.get(pane);
  if (!series)
    throw new Error(`chart-workbench: pane ${pane} has ${plot.kind} and no series for them`);
  createSeriesMarkers(
    series,
    engineMarkers(plot.marks, { kind: plot.kind, colour: drawn.theme.marker }),
  );
}

type ValuePlot = Extract<Plot, { kind: 'line' | 'histogram' | 'strip' }>;

function createValueSeries(drawn: Drawn, pane: number, plot: ValuePlot): Series {
  if (plot.kind === 'line') return drawn.chart.addSeries(LineSeries, lineOptions(plot), pane);
  if (plot.kind === 'histogram')
    return drawn.chart.addSeries(HistogramSeries, histogramOptions(plot.format, plot.base), pane);
  return drawn.chart.addSeries(HistogramSeries, stripOptions(), pane);
}

/** A strip's bar is full height wherever the session has a colour. */
function stripPoints(points: PlotPoint[]): PlotPoint[] {
  return points.map((point) => ({ ...point, value: point.colour ? STRIP_VALUE : undefined }));
}

function addValueSeries(drawn: Drawn, pane: number, plot: ValuePlot): void {
  const series = createValueSeries(drawn, pane, plot);
  series.setData(valuePoints(plot.kind === 'strip' ? stripPoints(plot.points) : plot.points));
  if (pane !== PRICE_PANE)
    series.priceScale().applyOptions(plot.kind === 'strip' ? STRIP_MARGINS : LEGEND_MARGINS);
  if (!drawn.markerSeries.has(pane)) drawn.markerSeries.set(pane, series);
}

function addGuide(drawn: Drawn, pane: number, plot: Extract<Plot, { kind: 'guide' }>): void {
  const guide = drawn.chart.addSeries(LineSeries, guideOptions(plot.colour, plot.label), pane);
  guide.setData(drawn.bars.map((bar) => ({ time: engineTime(bar.time), value: plot.value })));
}

/** The span filled to the pane's full height, on a scale of its own, painted under the candles. */
function addSpan(drawn: Drawn, plot: Extract<Plot, { kind: 'span' }>): void {
  const span = drawn.chart.addSeries(AreaSeries, spanOptions(plot.colour), PRICE_PANE);
  span.priceScale().applyOptions(SPAN_MARGINS);
  const held = drawn.bars.filter((bar) => bar.time >= plot.from && bar.time <= plot.to);
  span.setData(held.map((bar) => ({ time: engineTime(bar.time), value: SPAN_VALUE })));
  span.setSeriesOrder(BOTTOM_ORDER);
}

function addPlot(drawn: Drawn, pane: number, plot: Plot): void {
  if (plot.kind === 'dots' || plot.kind === 'arrows') addMarks(drawn, pane, plot);
  else if (plot.kind === 'guide') addGuide(drawn, pane, plot);
  else if (plot.kind === 'span') addSpan(drawn, plot);
  else addValueSeries(drawn, pane, plot);
}

function addPlots(drawn: Drawn, pane: number, plots: Plot[]): void {
  const order = (plot: Plot) => DRAW_ORDER[plot.kind];
  [...plots].sort((a, b) => order(a) - order(b)).forEach((plot) => addPlot(drawn, pane, plot));
}

function createSizedChart(setup: EngineSetup, content: ChartContent): IChartApi {
  const height = totalHeight(content);
  setup.container.style.height = `${height}px`;
  const size = { width: setup.container.clientWidth, height };
  return createChart(setup.container, { ...chartOptions(setup.theme, setup.timeLabels), ...size });
}

/** Each pane's share of the chart's height. In proportion, all at once: pixel heights set pane by pane resized each other. */
function sharePanes(chart: IChartApi, content: ChartContent): void {
  const panes = chart.panes();
  paneHeights(content).forEach((height, index) => panes[index]?.setStretchFactor(height));
}

/** Gives a drawn chart the content's heights; its bars, plots and view stay as they are. */
export function resize(setup: EngineSetup, chart: IChartApi, content: ChartContent): void {
  const height = totalHeight(content);
  setup.container.style.height = `${height}px`;
  chart.applyOptions({ height });
  sharePanes(chart, content);
}

/** Draws the content on a new chart in the container, fitted to its bars. */
export function draw(setup: EngineSetup, content: ChartContent): Drawn {
  const chart = createSizedChart(setup, content);
  const started = {
    chart,
    bars: content.bars,
    theme: setup.theme,
    markerSeries: new Map<number, Series>(),
  };
  const drawn: Drawn = { ...started, candles: addCandles(started) };
  if (content.barShape === 'volumeWidth') addVolumeWidths(drawn);
  if (showsVolume(content)) addVolume(drawn);
  addPlots(drawn, PRICE_PANE, content.pricePlots);
  // With no volume pane the indicators' panes start where it would have been.
  const firstPane = showsVolume(content) ? FIRST_INDICATOR_PANE : VOLUME_PANE;
  content.panes.forEach((pane, index) => addPlots(drawn, firstPane + index, pane.plots));
  sharePanes(chart, content);
  fitOpening(chart, content);
  return drawn;
}

/** The latest `opensOn` bars when the host asks for them, else every bar (ADR-0007). */
export function fitOpening(chart: IChartApi, content: ChartContent): void {
  const timeScale = chart.timeScale();
  const range = openingRange(content.bars.length, content.opensOn, timeScale.options().rightOffset);
  if (range) timeScale.setVisibleLogicalRange(range);
  else timeScale.fitContent();
}
