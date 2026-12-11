import type { Time } from '../drawing/model';
import type { ChartContent, ChartEngine, EngineTheme, Hover } from '../engine/chart-engine';
import type { Bar, BarShape, Plot, Timeframe, TimeLabels } from '../host-contract';
import { shownShape } from './bar-shape';
import { numberToken, textToken, withOpacity, type ColourOf } from '../theme';
import type { IndicatorEntry } from './indicator-set';
import { greyedRow, indicatorRow, priceHeadline, volumeRow, type LegendRow } from './legend-model';
import {
  createLegendView,
  type LegendActions,
  type LegendLook,
  type LegendView,
} from './legend-view';

/** What one chart shows: a timeframe's bars and the reader's indicators as they stand on it. */
export interface ChartState {
  timeframe: Timeframe;
  entries: IndicatorEntry[];
  timeLabels: TimeLabels;
  /** The reader's choice; drawn only where the timeframe can be (bar-shape.ts). */
  shape: BarShape;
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
  if (plot.kind === 'line' || plot.kind === 'guide' || plot.kind === 'span')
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

/** A span is shaded at the band opacity, so the candles show through it. */
function faded(plot: Plot, bandOpacity: number): Plot {
  return plot.kind === 'span' ? { ...plot, colour: withOpacity(plot.colour, bandOpacity) } : plot;
}

const isShown = (entry: IndicatorEntry) => entry.state === 'shown';
const isOnPrice = (entry: IndicatorEntry) => entry.indicator.placement === 'price';
/** An indicator with a pane of its own right now: placed in one, shown, with plots for it here. */
const hasPane = (entry: IndicatorEntry) =>
  isShown(entry) && !isOnPrice(entry) && entry.plots.length > 0;
/** What an entry draws on the price: its plots if it is placed there, and its price plots. */
const onThePrice = (entry: IndicatorEntry) => [
  ...(isOnPrice(entry) ? entry.plots : []),
  ...entry.pricePlots,
];

/** Whether any bar traded: an index's bars carry no volume, and the chart then has no volume pane. */
const hasVolume = (bars: Bar[]) => bars.some((bar) => bar.volume > 0);

export function chartContent(
  state: ChartState,
  root: HTMLElement,
  colourOf: ColourOf,
): ChartContent {
  const bandOpacity = numberToken(root, 'band-opacity');
  const resolve = (plot: Plot) => faded(withResolvedColours(plot, colourOf), bandOpacity);
  const resolved = (plots: Plot[]) => plots.map(resolve);
  const shown = state.entries.filter(isShown);
  const height = numberToken(root, 'pane-height');
  return {
    bars: state.timeframe.bars,
    opensOn: state.timeframe.opensOn,
    barShape: shownShape(state.shape, state.timeframe),
    priceHeight: numberToken(root, 'price-pane-height'),
    volumeHeight: hasVolume(state.timeframe.bars) ? numberToken(root, 'volume-pane-height') : 0,
    pricePlots: shown.flatMap((entry) => resolved(onThePrice(entry))),
    panes: shown.filter(hasPane).map((entry) => ({ height, plots: resolved(entry.plots) })),
  };
}

/** A legend row with the indicator it belongs to, so the row can carry its hide and remove buttons. */
export interface LegendEntry {
  row: LegendRow;
  /** The indicator the row's buttons act on; absent for the bar's line and for volume. */
  indicatorId?: string;
  /** The indicator's description, shown when the pointer rests on the row. */
  description?: string;
  state?: IndicatorEntry['state'];
}

/** An indicator's row: its values at the bar when shown; greyed, with its reason, when not. */
function entryRow(entry: IndicatorEntry, time: Time): LegendEntry {
  const { indicator, state } = entry;
  const read = [...entry.plots, ...entry.pricePlots];
  const row =
    state === 'shown'
      ? indicatorRow(indicator, read, time)
      : greyedRow(indicator.name, entry.reason);
  return { row, indicatorId: indicator.id, state, description: indicator.description };
}

/** Each pane's legend for the bar being read: price, volume if any bar traded, then one pane per shown pane indicator. */
export function legendRows(
  state: ChartState,
  bar: Bar,
  cursorPrice: number | null,
): LegendEntry[][] {
  const headline = { row: priceHeadline({ bar, cursorPrice, timeLabels: state.timeLabels }) };
  const rowOf = (entry: IndicatorEntry) => entryRow(entry, bar.time);
  // The price pane also lists the pane indicators that have no pane right now (indicators.md, rule 7).
  const listedOnPrice = [
    ...state.entries.filter(isOnPrice),
    ...state.entries.filter((entry) => !isOnPrice(entry) && !hasPane(entry)),
  ];
  const paneRows = state.entries.filter(hasPane).map((entry) => [rowOf(entry)]);
  const volumeRows = hasVolume(state.timeframe.bars) ? [[{ row: volumeRow(bar) }]] : [];
  return [[headline, ...listedOnPrice.map(rowOf)], ...volumeRows, ...paneRows];
}

/** What the legends need: where they sit, the engine they follow, and what they read. */
export interface LegendSetup {
  layer: HTMLElement;
  engine: ChartEngine;
  state: ChartState;
  colourOf: ColourOf;
  actions: LegendActions;
}

/**
 * The legends laid over a chart's panes. Returns what redraws them for a hovered bar, or for
 * the latest bar when none is hovered.
 */
export function createLegends(setup: LegendSetup): (hover: Hover | null) => void {
  const { layer, engine, state, colourOf, actions } = setup;
  const barAt = new Map<Time, Bar>(state.timeframe.bars.map((bar) => [bar.time, bar]));
  const latest = state.timeframe.bars.at(-1);
  let views: LegendView[] = [];
  const render = (hover: Hover | null) => {
    const bar = (hover && barAt.get(hover.time)) ?? latest;
    if (!bar) return;
    const rows = legendRows(state, bar, hover?.cursorPrice ?? null);
    if (views.length !== rows.length)
      views = replaceViews(layer, rows.length, { colourOf, actions });
    const tops = engine.paneTops();
    views.forEach((view, pane) => placeAndRender(view, tops[pane] ?? 0, rows[pane] ?? []));
  };
  render(null);
  return render;
}

const LEGEND_INSET = 4;

function replaceViews(layer: HTMLElement, count: number, look: LegendLook): LegendView[] {
  const views = Array.from({ length: count }, () => createLegendView(look));
  layer.replaceChildren(...views.map((view) => view.element));
  return views;
}

function placeAndRender(view: LegendView, paneTop: number, rows: LegendEntry[]): void {
  view.element.style.top = `${paneTop + LEGEND_INSET}px`;
  view.render(rows);
}
