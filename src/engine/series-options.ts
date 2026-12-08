import { CrosshairMode, LineStyle, LineType } from 'lightweight-charts';
import type { Time as EngineTime } from 'lightweight-charts';
import { formatValue } from '../format-values';
import type { LinePlot, TimeLabels, ValueFormat } from '../host-contract';
import type { EngineTheme } from './chart-engine';

const THIN = 1;
const REGULAR = 2;
const MIN_MOVE = 0.01;
const RIGHT_OFFSET_BARS = 4;

function layoutOptions(theme: EngineTheme) {
  return {
    background: { color: theme.canvas },
    textColor: theme.inkMuted,
    fontSize: theme.textSize,
    fontFamily: theme.font,
    panes: { separatorColor: theme.line, enableResize: false },
  };
}

function crosshairOptions(theme: EngineTheme) {
  const line = {
    color: theme.lineStrong,
    width: THIN,
    style: LineStyle.Dashed,
    labelBackgroundColor: theme.lineStrong,
  } as const;
  return { mode: CrosshairMode.Normal, vertLine: line, horzLine: line };
}

/** Bars labelled by their number, for a chart that hides its dates. */
function barNumberLabels() {
  return {
    timeScale: { tickMarkFormatter: (time: EngineTime) => String(time) },
    localization: { timeFormatter: (time: EngineTime) => `Bar ${time}` },
  };
}

/** Intraday bars: the axis shows clock times, and the date where a day turns (ADR-0004). */
function clockLabels() {
  return { timeScale: { timeVisible: true, secondsVisible: false }, localization: {} };
}

const DATE_LABELS = { timeScale: {}, localization: {} };

function timeLabelOptions(timeLabels: TimeLabels) {
  if (timeLabels === 'barNumbers') return barNumberLabels();
  return timeLabels === 'clock' ? clockLabels() : DATE_LABELS;
}

/** The chart's own options: colours, the scale's fixed width, and how times are labelled. */
export function chartOptions(theme: EngineTheme, timeLabels: TimeLabels) {
  const labels = timeLabelOptions(timeLabels);
  return {
    layout: layoutOptions(theme),
    grid: { vertLines: { color: theme.line }, horzLines: { color: theme.line } },
    // One fixed width, so the legend's right edge can clear the scale on every pane.
    rightPriceScale: { borderColor: theme.line, minimumWidth: theme.scaleWidth },
    timeScale: { borderColor: theme.line, rightOffset: RIGHT_OFFSET_BARS, ...labels.timeScale },
    crosshair: crosshairOptions(theme),
    localization: labels.localization,
  };
}

export function candleOptions(theme: EngineTheme) {
  return {
    upColor: theme.up,
    downColor: theme.down,
    borderUpColor: theme.up,
    borderDownColor: theme.down,
    wickUpColor: theme.up,
    wickDownColor: theme.down,
    priceLineVisible: false,
    ...valueScale(),
  };
}

/** A scale that prints values the way the legend does. */
export function valueScale(format: ValueFormat = 'number') {
  const formatter = (value: number) => formatValue(value, format);
  return { priceFormat: { type: 'custom', formatter, minMove: MIN_MOVE } as const };
}

const QUIET = { priceLineVisible: false, lastValueVisible: false } as const;

export function histogramOptions(format?: ValueFormat) {
  return { ...QUIET, ...valueScale(format) };
}

/** A strip's bars mean a colour, not a height: its scale prints nothing. */
export function stripOptions() {
  return {
    ...QUIET,
    priceFormat: { type: 'custom', formatter: () => '', minMove: MIN_MOVE } as const,
  };
}

/** Room at a pane's top for its legend row, so the row never sits on the plot. */
export const LEGEND_MARGINS = { scaleMargins: { top: 0.22, bottom: 0.1 } } as const;
/** A strip fills its pane below the legend row. */
export const STRIP_MARGINS = { scaleMargins: { top: 0.22, bottom: 0 } } as const;

export function lineOptions(plot: LinePlot) {
  return {
    ...QUIET,
    ...valueScale(plot.format),
    color: plot.colour,
    lineWidth: plot.dashed ? THIN : REGULAR,
    lineStyle: plot.dashed ? LineStyle.Dashed : LineStyle.Solid,
    lineType: plot.stepped ? LineType.WithSteps : LineType.Simple,
    // A held value's latest is the reading, so a stepped line keeps its label on the scale.
    lastValueVisible: Boolean(plot.stepped),
    crosshairMarkerVisible: !plot.dashed,
  } as const;
}

export function guideOptions(colour: string) {
  return { ...QUIET, color: colour, lineWidth: THIN, crosshairMarkerVisible: false } as const;
}
