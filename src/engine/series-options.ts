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

/** The candles drawn clear: kept for the scale, the crosshair, markers and drawings while the
 * Volume width series draws the bars (ADR-0006). */
export const CLEAR_CANDLES = {
  upColor: 'transparent',
  downColor: 'transparent',
  borderUpColor: 'transparent',
  borderDownColor: 'transparent',
  wickUpColor: 'transparent',
  wickDownColor: 'transparent',
  lastValueVisible: false,
};

/** A scale that prints values the way the legend does. */
export function valueScale(format: ValueFormat = 'number') {
  const formatter = (value: number) => formatValue(value, format);
  return { priceFormat: { type: 'custom', formatter, minMove: MIN_MOVE } as const };
}

const QUIET = { priceLineVisible: false, lastValueVisible: false } as const;

export function histogramOptions(format?: ValueFormat, base = 0) {
  return { ...QUIET, ...valueScale(format), base };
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

/** A guide's label shows on the price scale, in its colour, beside its value. */
export function guideOptions(colour: string, label?: string) {
  const labelled = label === undefined ? {} : { lastValueVisible: true, title: label };
  return {
    ...QUIET,
    color: colour,
    lineWidth: THIN,
    crosshairMarkerVisible: false,
    ...labelled,
  } as const;
}

/** A span's own scale, which prints nothing: its area fills the pane's height whatever the prices. */
export const SPAN_SCALE = 'span';
/** A span's value at every bar, the top of its fixed 0-to-1 range, so the area reaches the top. */
export const SPAN_VALUE = 1;
const SPAN_RANGE = { priceRange: { minValue: 0, maxValue: SPAN_VALUE } };
/** An area with no line, filled evenly: a histogram's gaps between bars would stripe it. */
export function spanOptions(colour: string) {
  return {
    ...QUIET,
    lineVisible: false,
    topColor: colour,
    bottomColor: colour,
    crosshairMarkerVisible: false,
    autoscaleInfoProvider: () => SPAN_RANGE,
    priceScaleId: SPAN_SCALE,
    priceFormat: { type: 'custom', formatter: () => '', minMove: MIN_MOVE } as const,
  };
}
export const SPAN_MARGINS = { scaleMargins: { top: 0, bottom: 0 }, visible: false } as const;
