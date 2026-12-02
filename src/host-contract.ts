import type { Time } from './drawing/model';

/** A share of a bar's volume drawn inside the bar (delivered shares). */
export interface VolumePart {
  value: number;
  label: string;
}

/** One bar of one timeframe, as the host supplies it. */
export interface Bar {
  time: Time;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  volumeParts?: VolumePart[];
}

/** One set of bars under a label; the library never builds one from another (P1). */
export interface Timeframe {
  id: string;
  /** The timeframe's name in words: "Daily". */
  label: string;
  /** What its button shows where room is short: "D". The label when left out. */
  shortLabel?: string;
  bars: Bar[];
}

/** A value at a bar's time; without a value it is a gap. */
export interface PlotPoint {
  time: Time;
  value?: number;
  /** A histogram's or a strip's own colour for this bar. */
  colour?: string;
}

/** How a value prints: a number in full, a signed percent of a ratio, or a large count shortened. */
export type ValueFormat = 'number' | 'percent' | 'compact';

export interface LinePlot {
  kind: 'line';
  name: string;
  colour: string;
  points: PlotPoint[];
  stepped?: boolean;
  dashed?: boolean;
  format?: ValueFormat;
}

export interface HistogramPlot {
  kind: 'histogram';
  name: string;
  points: PlotPoint[];
  format?: ValueFormat;
}

/** A full-height bar per session in its colour, with a key from colour to words. */
export interface StripPlot {
  kind: 'strip';
  points: PlotPoint[];
  key: { colour: string; label: string }[];
}

export type MarkSide = 'above' | 'below' | 'on';

export interface Mark {
  time: Time;
  side: MarkSide;
  text: string;
  /** A dot's colour; arrows take the theme's. */
  colour?: string;
}

/** Dots whose text shows in the legend under the cursor. */
export interface DotsPlot {
  kind: 'dots';
  marks: Mark[];
}

/** Arrows with their text on the chart. */
export interface ArrowsPlot {
  kind: 'arrows';
  marks: Mark[];
}

/** A thin level across the pane, not read out. */
export interface GuidePlot {
  kind: 'guide';
  value: number;
  colour: string;
}

export type Plot = LinePlot | HistogramPlot | StripPlot | DotsPlot | ArrowsPlot | GuidePlot;

/** A named thing the host supplies that can be shown on the chart. */
export interface Indicator {
  id: string;
  name: string;
  family: string;
  placement: 'price' | 'pane';
  shownAtStart?: boolean;
  /** Timeframe id -> that timeframe's plots. */
  plots: Record<string, Plot[]>;
  /** Timeframe id -> why it has no plots there ("daily only"). */
  unavailable?: Record<string, string>;
}

/** One security's timeframes and indicators. */
export interface ChartInput {
  timeframes: Timeframe[];
  indicators: Indicator[];
}

/** A host that gives one chart (docs/algorithms/host-contract.md). */
export interface FixedHost {
  chart: ChartInput;
  anchorBy?: 'time' | 'position';
  timeLabels?: 'dates' | 'barNumbers';
  storageKey?: string;
}
