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
  });
}

function assertPlot(plot: Plot, where: string): void {
  if (VALUE_KINDS.includes(plot?.kind))
    return assertInTimeOrder((plot as { points: { time: Time }[] }).points, `${where}.points`);
  if (MARK_KINDS.includes(plot?.kind))
    return assertMarksAreWhole(plot as Extract<Plot, { kind: 'dots' }>, where);
  if (plot?.kind !== 'guide')
    throw new ChartInputError(`${where}.kind "${plot?.kind}" is not a plot kind`);
  if (!Number.isFinite(plot.value)) throw new ChartInputError(`${where}.value must be a number`);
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

/** Throws a ChartInputError naming the first plot of the indicator that can't be drawn. */
export function assertIndicatorPlots(indicator: Indicator, where: string): void {
  if (typeof indicator?.plots !== 'object' || indicator.plots === null) {
    throw new ChartInputError(`${where}.plots must map a timeframe's id to its plots`);
  }
  for (const [timeframeId, plots] of Object.entries(indicator.plots)) {
    const plotsWhere = `${where}.plots.${timeframeId}`;
    if (!Array.isArray(plots)) throw new ChartInputError(`${plotsWhere} must be a list`);
    plots.forEach((plot, index) => assertPlot(plot, `${plotsWhere}[${index}]`));
    assertPaneHasValues(indicator, plots, plotsWhere);
  }
}
