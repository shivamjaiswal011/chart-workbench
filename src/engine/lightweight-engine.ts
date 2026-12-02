import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  LineSeries,
} from 'lightweight-charts';
import type {
  IChartApi,
  ISeriesApi,
  MouseEventParams,
  SeriesType,
  Time as EngineTime,
} from 'lightweight-charts';
import type { Time } from '../drawing/model';
import type { Bar, Plot, PlotPoint } from '../host-contract';
import {
  FIRST_INDICATOR_PANE,
  PRICE_PANE,
  VOLUME_PANE,
  type ChartContent,
  type ChartEngine,
  type EngineTheme,
  type Hover,
} from './chart-engine';
import { engineMarkers } from './markers';
import { createOverlay, createPricePane, type Overlay } from './price-pane';
import {
  candleOptions,
  chartOptions,
  guideOptions,
  histogramOptions,
  LEGEND_MARGINS,
  lineOptions,
  STRIP_MARGINS,
  stripOptions,
} from './series-options';

type Series = ISeriesApi<SeriesType>;

/** What the engine is created with: where it draws and how it looks. */
export interface EngineSetup {
  container: HTMLElement;
  theme: EngineTheme;
  timeLabels: 'dates' | 'barNumbers';
}

/** One chart being drawn: the vendor's chart, its candles, and each pane's first value series. */
interface Drawn {
  chart: IChartApi;
  candles: Series;
  /** Pane index -> the series a pane's dots sit on. */
  markerSeries: Map<number, Series>;
  bars: Bar[];
  theme: EngineTheme;
}

const TIME_AXIS_HEIGHT = 28;
const SEPARATOR_HEIGHT = 1;
// Value series first: a pane's dots need the line they sit on, and its scale takes the first series' format.
const DRAW_ORDER = { line: 0, histogram: 0, strip: 0, guide: 1, dots: 2, arrows: 2 } as const;
const STRIP_VALUE = 1;

const engineTime = (time: Time) => time as EngineTime;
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
    return drawn.chart.addSeries(HistogramSeries, histogramOptions(plot.format), pane);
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
  const guide = drawn.chart.addSeries(LineSeries, guideOptions(plot.colour), pane);
  guide.setData(drawn.bars.map((bar) => ({ time: engineTime(bar.time), value: plot.value })));
}

function addPlot(drawn: Drawn, pane: number, plot: Plot): void {
  if (plot.kind === 'dots' || plot.kind === 'arrows') addMarks(drawn, pane, plot);
  else if (plot.kind === 'guide') addGuide(drawn, pane, plot);
  else addValueSeries(drawn, pane, plot);
}

function addPlots(drawn: Drawn, pane: number, plots: Plot[]): void {
  const order = (plot: Plot) => DRAW_ORDER[plot.kind];
  [...plots].sort((a, b) => order(a) - order(b)).forEach((plot) => addPlot(drawn, pane, plot));
}

/** Every pane's height, top to bottom: price, volume, then the content's panes. */
function paneHeights(content: ChartContent): number[] {
  return [content.priceHeight, content.volumeHeight, ...content.panes.map((pane) => pane.height)];
}

function totalHeight(content: ChartContent): number {
  const heights = paneHeights(content);
  const separators = (heights.length - 1) * SEPARATOR_HEIGHT;
  return heights.reduce((sum, height) => sum + height, 0) + separators + TIME_AXIS_HEIGHT;
}

function createSizedChart(setup: EngineSetup, content: ChartContent): IChartApi {
  const height = totalHeight(content);
  setup.container.style.height = `${height}px`;
  const size = { width: setup.container.clientWidth, height };
  return createChart(setup.container, { ...chartOptions(setup.theme, setup.timeLabels), ...size });
}

function draw(setup: EngineSetup, content: ChartContent): Drawn {
  const chart = createSizedChart(setup, content);
  const started = {
    chart,
    bars: content.bars,
    theme: setup.theme,
    markerSeries: new Map<number, Series>(),
  };
  const drawn: Drawn = { ...started, candles: addCandles(started) };
  addVolume(drawn);
  addPlots(drawn, PRICE_PANE, content.pricePlots);
  content.panes.forEach((pane, index) => addPlots(drawn, FIRST_INDICATOR_PANE + index, pane.plots));
  // In proportion, all at once: pixel heights set pane by pane resized each other.
  const panes = chart.panes();
  paneHeights(content).forEach((height, index) => panes[index]?.setStretchFactor(height));
  chart.timeScale().fitContent();
  return drawn;
}

function hoverOf(drawn: Drawn, param: MouseEventParams): Hover | null {
  if (param.time === undefined || !param.point) return null;
  const onPrice = param.paneIndex === PRICE_PANE;
  const cursorPrice = onPrice ? drawn.candles.coordinateToPrice(param.point.y) : null;
  return { time: param.time as Time, cursorPrice };
}

/** Each pane's top edge, from the heights asked for: known before the page has laid the chart out. */
function paneTops(content: ChartContent): number[] {
  const tops: number[] = [];
  let top = 0;
  for (const height of paneHeights(content)) {
    tops.push(top);
    top += height + SEPARATOR_HEIGHT;
  }
  return tops;
}

/** Keeps the chart as wide as its container; its height is the panes' sum. */
function followWidth(
  setup: EngineSetup,
  currentChart: () => IChartApi | undefined,
): ResizeObserver {
  const observer = new ResizeObserver(() => {
    currentChart()?.applyOptions({ width: setup.container.clientWidth });
  });
  observer.observe(setup.container);
  return observer;
}

/** The chart being shown, with the content it was drawn from. */
interface Showing {
  drawn: Drawn;
  content: ChartContent;
}

/** Draws the content with the overlay on its bars, and reports every crosshair move as a hover. */
function showWithHover(setup: EngineSetup, content: ChartContent, hooks: ShowHooks): Showing {
  const drawn = draw(setup, content);
  drawn.candles.attachPrimitive(hooks.overlay.primitive);
  drawn.chart.subscribeCrosshairMove((param) => hooks.notify(hoverOf(drawn, param)));
  return { drawn, content };
}

/** What a shown chart is wired to: the drawings' overlay and the hover listener. */
interface ShowHooks {
  overlay: Overlay;
  notify: (hover: Hover | null) => void;
}

/** The engine on TradingView's Lightweight Charts v5: one chart, a pane per reading. */
class LightweightEngine implements ChartEngine {
  private showing: Showing | undefined;
  private listener: (hover: Hover | null) => void = () => {};
  private readonly overlay = createOverlay();
  private readonly widthObserver: ResizeObserver;
  readonly pricePane = createPricePane(() => this.showing?.drawn, this.overlay);

  constructor(private readonly setup: EngineSetup) {
    this.widthObserver = followWidth(setup, () => this.showing?.drawn.chart);
  }

  // Arrow properties: a host of this object passes these on as bare functions.
  show = (content: ChartContent, view: 'fit' | 'keep'): void => {
    const timeScale = this.showing?.drawn.chart.timeScale();
    const range = view === 'keep' ? (timeScale?.getVisibleLogicalRange() ?? null) : null;
    this.clear();
    const hooks = { overlay: this.overlay, notify: (hover: Hover | null) => this.listener(hover) };
    this.showing = showWithHover(this.setup, content, hooks);
    if (range) this.showing.drawn.chart.timeScale().setVisibleLogicalRange(range);
  };

  onHover = (listener: (hover: Hover | null) => void): void => {
    this.listener = listener;
  };

  paneTops = (): number[] => (this.showing ? paneTops(this.showing.content) : []);

  destroy = (): void => {
    this.widthObserver.disconnect();
    this.clear();
  };

  private clear(): void {
    this.showing?.drawn.chart.remove();
    this.showing = undefined;
  }
}

export function createLightweightEngine(setup: EngineSetup): ChartEngine {
  return new LightweightEngine(setup);
}
