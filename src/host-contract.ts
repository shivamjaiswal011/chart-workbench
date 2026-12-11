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
  /** The share of its slot the bar's box fills in Volume width: above 0, at most 1 (ADR-0006). */
  volumeWidth?: number;
}

/** How the price pane draws its bars: candles, or boxes as wide as each bar's `volumeWidth`. */
export type BarShape = 'candles' | 'volumeWidth';

/** One set of bars under a label; the library never builds one from another (P1). */
export interface Timeframe {
  id: string;
  /** The timeframe's name in words: "Daily". */
  label: string;
  /** What its button shows where room is short: "D". The label when left out. */
  shortLabel?: string;
  bars: Bar[];
  /** How many of its latest bars the chart opens on (a year of daily bars); all when left out (ADR-0007). */
  opensOn?: number;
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
  /** Drawn, but not read out in the legend: a reference band beside the reading. */
  quiet?: boolean;
  format?: ValueFormat;
}

export interface HistogramPlot {
  kind: 'histogram';
  name: string;
  points: PlotPoint[];
  format?: ValueFormat;
  /** The level its bars rise above or fall below: a ratio's 1. Zero when left out. */
  base?: number;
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
  /** A dot's short tag, drawn beside it on the chart ("R"); a dot has none when left out. */
  label?: string;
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

/** A thin level across the pane, not read out; a label names it on the price scale. */
export interface GuidePlot {
  kind: 'guide';
  value: number;
  colour: string;
  label?: string;
}

/** The bars from `from` to `to`, both included, shaded behind the candles (price pane only). */
export interface SpanPlot {
  kind: 'span';
  from: Time;
  to: Time;
  colour: string;
}

export type Plot =
  LinePlot | HistogramPlot | StripPlot | DotsPlot | ArrowsPlot | GuidePlot | SpanPlot;

/** A named thing the host supplies that can be shown on the chart. */
export interface Indicator {
  id: string;
  name: string;
  /** Words for the reader who rests on its legend row or its menu row. */
  description?: string;
  family: string;
  placement: 'price' | 'pane';
  shownAtStart?: boolean;
  /** Timeframe id -> that timeframe's plots. */
  plots: Record<string, Plot[]>;
  /** Timeframe id -> plots drawn on the price while the indicator is shown, whatever its placement. */
  pricePlots?: Record<string, Plot[]>;
  /** Timeframe id -> why it has no plots there ("daily only"). */
  unavailable?: Record<string, string>;
}

/** One security's timeframes and indicators. */
export interface ChartInput {
  timeframes: Timeframe[];
  /** The timeframe shown when the reader has none remembered; the first with bars when left out. */
  opensOn?: string;
  indicators: Indicator[];
}

/** How bar times read: dates, bar numbers where dates are hidden, or clock times for intraday bars (ADR-0004). */
export type TimeLabels = 'dates' | 'barNumbers' | 'clock';

/** A host that gives one chart (docs/algorithms/host-contract.md). */
export interface FixedHost {
  chart: ChartInput;
  anchorBy?: 'time' | 'position';
  timeLabels?: TimeLabels;
  storageKey?: string;
}

/** One thing a chart can show, as the host lists it: a stock, an index. */
export interface Security {
  id: string;
  /** What the reader types and sees: "RELIANCE". */
  name: string;
  /** Optional words beside the name: "Reliance Industries · Oil and gas". */
  detail?: string;
}

/** How many charts show at once and how they are arranged (securities-grid-and-layouts.md, rule 7). */
export type Grid = 'one' | 'side-by-side' | 'stacked' | 'four';

/** Which of a grid's charts follow the one the reader changes (ADR-0003). */
export interface Links {
  timeframe: boolean;
  zoom: boolean;
}

/** The grid and each cell's security a catalogue host opens with (rule 23), and its starting links. */
export interface OpeningArrangement {
  grid: Grid;
  /** One listed security id per cell, in reading order. */
  securities: string[];
  links: Links;
}

/** A host that lists securities and loads each on request (securities-grid-and-layouts.md). */
export interface CatalogueHost {
  securities: Security[];
  /** That security's chart input, or a rejection whose message the reader is shown. */
  load: (securityId: string) => Promise<ChartInput>;
  /** The security shown when nothing is remembered. */
  startWith: string;
  /** The charts to open with, whatever is remembered; their timeframes and indicators are still the reader's. */
  opens?: OpeningArrangement;
  /** `fill`: the workbench is as tall as its container, and the grid's rows share that height (ADR-0004). */
  height?: 'fill';
  anchorBy?: 'time' | 'position';
  timeLabels?: TimeLabels;
  storageKey?: string;
}

/** What a workbench is created with: one chart, or a catalogue of securities. */
export type Host = FixedHost | CatalogueHost;
