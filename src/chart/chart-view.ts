import type { Time } from '../drawing/model';
import type { ChartContent, ChartEngine, EngineTheme, Hover } from '../engine/chart-engine';
import type { Bar, Indicator, Plot, Timeframe } from '../host-contract';
import { numberToken, textToken, withOpacity, type ColourOf } from '../theme';
import { indicatorRow, priceHeadline, volumeRow, type LegendRow } from './legend-model';
import { createLegendView, type LegendView } from './legend-view';
import { onBarsOnly } from './on-bars-only';

/** An indicator with the plots it draws on the shown timeframe, colours resolved. */
export interface ShownIndicator {
  indicator: Indicator;
  plots: Plot[];
}

/** What one chart shows: a timeframe's bars and the indicators on it. */
export interface ChartState {
  timeframe: Timeframe;
  shown: ShownIndicator[];
  timeLabels: 'dates' | 'barNumbers';
}

/** The resolved theme the engine paints with (P5). */
export function engineTheme(root: HTMLElement, colourOf: ColourOf): EngineTheme {
  const volumeOpacity = numberToken(root, 'volume-opacity');
  return {
    canvas: colourOf('canvas'),
    inkMuted: colourOf('ink-muted'),
    line: colourOf('line'),
    lineStrong: colourOf('line-strong'),
    up: colourOf('up'),
    down: colourOf('down'),
    upVolume: withOpacity(colourOf('up'), volumeOpacity),
    downVolume: withOpacity(colourOf('down'), volumeOpacity),
    marker: colourOf('ink-muted'),
    font: textToken(root, 'font'),
    textSize: numberToken(root, 'text-small'),
    scaleWidth: numberToken(root, 'scale-width'),
  };
}

function withResolvedColours(plot: Plot, colourOf: ColourOf): Plot {
  if (plot.kind === 'line' || plot.kind === 'guide')
    return { ...plot, colour: colourOf(plot.colour) };
  if (plot.kind === 'dots') {
    const marks = plot.marks.map((mark) =>
      mark.colour ? { ...mark, colour: colourOf(mark.colour) } : mark,
    );
    return { ...plot, marks };
  }
  if (plot.kind === 'arrows') return plot;
  const points = plot.points.map((point) =>
    point.colour ? { ...point, colour: colourOf(point.colour) } : point,
  );
  return { ...plot, points };
}

/** The indicators marked to show at start that have plots on the timeframe, kept to its bars. */
export function shownAtStart(indicators: Indicator[], timeframe: Timeframe): ShownIndicator[] {
  const barTimes = new Set(timeframe.bars.map((bar) => bar.time));
  return indicators
    .filter((indicator) => indicator.shownAtStart && indicator.plots[timeframe.id]?.length)
    .map((indicator) => {
      const plots = indicator.plots[timeframe.id] ?? [];
      return { indicator, plots: plots.map((plot) => onBarsOnly(plot, barTimes)) };
    });
}

const onPrice = (shown: ShownIndicator) => shown.indicator.placement === 'price';

export function chartContent(
  state: ChartState,
  root: HTMLElement,
  colourOf: ColourOf,
): ChartContent {
  const resolved = (plots: Plot[]) => plots.map((plot) => withResolvedColours(plot, colourOf));
  const paneHeight = numberToken(root, 'pane-height');
  return {
    bars: state.timeframe.bars,
    priceHeight: numberToken(root, 'price-pane-height'),
    volumeHeight: numberToken(root, 'volume-pane-height'),
    pricePlots: state.shown.filter(onPrice).flatMap((shown) => resolved(shown.plots)),
    panes: state.shown
      .filter((shown) => !onPrice(shown))
      .map((shown) => ({ height: paneHeight, plots: resolved(shown.plots) })),
  };
}

/** Each pane's legend rows for the bar being read: price, volume, then one pane per indicator. */
export function legendRows(state: ChartState, bar: Bar, cursorPrice: number | null): LegendRow[][] {
  const rowOf = (shown: ShownIndicator) => indicatorRow(shown.indicator, shown.plots, bar.time);
  const headline = priceHeadline({ bar, cursorPrice, timeLabels: state.timeLabels });
  const priceRows = [headline, ...state.shown.filter(onPrice).map(rowOf)];
  const paneRows = state.shown.filter((shown) => !onPrice(shown)).map((shown) => [rowOf(shown)]);
  return [priceRows, [volumeRow(bar)], ...paneRows];
}

/** What the legends need: where they sit, the engine they follow, and what they read. */
export interface LegendSetup {
  layer: HTMLElement;
  engine: ChartEngine;
  state: ChartState;
  colourOf: ColourOf;
}

/** The legends laid over a chart's panes, following the hovered bar; the latest bar when none is. */
export function attachLegends({ layer, engine, state, colourOf }: LegendSetup): void {
  const barAt = new Map<Time, Bar>(state.timeframe.bars.map((bar) => [bar.time, bar]));
  const latest = state.timeframe.bars.at(-1);
  let views: LegendView[] = [];
  const render = (hover: Hover | null) => {
    const bar = (hover && barAt.get(hover.time)) ?? latest;
    if (!bar) return;
    const rows = legendRows(state, bar, hover?.cursorPrice ?? null);
    if (views.length !== rows.length) views = replaceViews(layer, rows.length, colourOf);
    const tops = engine.paneTops();
    views.forEach((view, pane) => placeAndRender(view, tops[pane] ?? 0, rows[pane] ?? []));
  };
  engine.onHover(render);
  render(null);
}

const LEGEND_INSET = 4;

function replaceViews(layer: HTMLElement, count: number, colourOf: ColourOf): LegendView[] {
  const views = Array.from({ length: count }, () => createLegendView(colourOf));
  layer.replaceChildren(...views.map((view) => view.element));
  return views;
}

function placeAndRender(view: LegendView, paneTop: number, rows: LegendRow[]): void {
  view.element.style.top = `${paneTop + LEGEND_INSET}px`;
  view.render(rows);
}
