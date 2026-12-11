import type { Time } from './drawing/model';
import type { Indicator, Plot } from './host-contract';
import { ChartInputError } from './chart-input-error';

const VALUE_KINDS = ['line', 'histogram', 'strip'];
const MARK_KINDS = ['dots', 'arrows'];

function assertInTimeOrder(items: { time: Time }[], where: string): void {
  if (!Array.isArray(items)) throw new ChartInputError(`${where} must be a list`);
  items.forEach((item, index) => {
    const previous = items[index - 1];
    if (previous && !(previous.time < item.time)) {
      throw new ChartInputError(`${where}[${index}].time must be after the one before it`);
    }
  });
}

function assertMarksAreWhole(
  plot: Extract<Plot, { kind: 'dots' | 'arrows' }>,
  where: string,
): void {
  if (!Array.isArray(plot.marks)) throw new ChartInputError(`${where}.marks must be a list`);
  plot.marks.forEach((mark, index) => {
    if (typeof mark?.text !== 'string')
      throw new ChartInputError(`${where}.marks[${index}].text must be text`);
    if (mark.label !== undefined && typeof mark.label !== 'string')
      throw new ChartInputError(`${where}.marks[${index}].label must be text`);
  });
}

function assertGuide(plot: Extract<Plot, { kind: 'guide' }>, where: string): void {
  if (!Number.isFinite(plot.value)) throw new ChartInputError(`${where}.value must be a number`);
  if (plot.label !== undefined && typeof plot.label !== 'string')
    throw new ChartInputError(`${where}.label must be text`);
}

const isTime = (value: unknown) => typeof value === 'string' || Number.isFinite(value);

function assertSpan(plot: Extract<Plot, { kind: 'span' }>, where: string): void {
  if (!isTime(plot.from)) throw new ChartInputError(`${where}.from must be a bar's time`);
  if (!isTime(plot.to)) throw new ChartInputError(`${where}.to must be a bar's time`);
  if (plot.to < plot.from) throw new ChartInputError(`${where}.to must not be before its from`);
}

function assertHistogramBase(plot: Extract<Plot, { kind: 'histogram' }>, where: string): void {
  if (plot.base !== undefined && !Number.isFinite(plot.base))
    throw new ChartInputError(`${where}.base must be a number`);
}

function assertValuePlot(plot: Plot, where: string): void {
  if (plot.kind === 'histogram') assertHistogramBase(plot, where);
  assertInTimeOrder((plot as { points: { time: Time }[] }).points, `${where}.points`);
}

function assertPlot(plot: Plot, where: string): void {
  if (VALUE_KINDS.includes(plot?.kind)) return assertValuePlot(plot, where);
  if (MARK_KINDS.includes(plot?.kind))
    return assertMarksAreWhole(plot as Extract<Plot, { kind: 'dots' }>, where);
  if (plot?.kind === 'guide') return assertGuide(plot, where);
  if (plot?.kind === 'span') return assertSpan(plot, where);
  throw new ChartInputError(
    `${where}.kind "${(plot as Plot | undefined)?.kind}" is not a plot kind`,
  );
}

/** A pane needs a series of its own for its scale, and for its dots to sit on. */
function assertPaneHasValues(indicator: Indicator, plots: Plot[], where: string): void {
  if (indicator.placement !== 'pane' || plots.length === 0) return;
  if (!plots.some((plot) => VALUE_KINDS.includes(plot.kind))) {
    throw new ChartInputError(
      `${where} must hold a line, histogram or strip, as its indicator has a pane`,
    );
  }
}

function assertPlotsByTimeframe(plotsByTimeframe: Record<string, Plot[]>, where: string): void {
  for (const [timeframeId, plots] of Object.entries(plotsByTimeframe)) {
    const plotsWhere = `${where}.${timeframeId}`;
    if (!Array.isArray(plots)) throw new ChartInputError(`${plotsWhere} must be a list`);
    plots.forEach((plot, index) => assertPlot(plot, `${plotsWhere}[${index}]`));
  }
}

const isPlotMap = (value: unknown): value is Record<string, Plot[]> =>
  typeof value === 'object' && value !== null;

/** Throws a ChartInputError naming the first plot of the indicator that can't be drawn. */
export function assertIndicatorPlots(indicator: Indicator, where: string): void {
  if (!isPlotMap(indicator?.plots)) {
    throw new ChartInputError(`${where}.plots must map a timeframe's id to its plots`);
  }
  assertPlotsByTimeframe(indicator.plots, `${where}.plots`);
  for (const [timeframeId, plots] of Object.entries(indicator.plots)) {
    assertPaneHasValues(indicator, plots, `${where}.plots.${timeframeId}`);
  }
  if (indicator.pricePlots === undefined) return;
  if (!isPlotMap(indicator.pricePlots))
    throw new ChartInputError(`${where}.pricePlots must map a timeframe's id to its plots`);
  assertPlotsByTimeframe(indicator.pricePlots, `${where}.pricePlots`);
}
