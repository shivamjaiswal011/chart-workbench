import type { Time } from '../drawing/model';
import type { Bar, BarShape, Plot } from '../host-contract';
import type { BarRange } from './view-edges';

/** The colours and sizes the engine paints with, already resolved from the tokens. */
export interface EngineTheme {
  canvas: string;
  inkMuted: string;
  line: string;
  lineStrong: string;
  up: string;
  down: string;
  upVolume: string;
  downVolume: string;
  marker: string;
  font: string;
  textSize: number;
  scaleWidth: number;
}

/** A pane under volume: its height and what it draws. */
export interface PaneContent {
  height: number;
  plots: Plot[];
}

/** Everything one chart shows. Plot colours are already resolved. */
export interface ChartContent {
  bars: Bar[];
  priceHeight: number;
  /** 0 when no bar traded: the chart then has no volume pane. */
  volumeHeight: number;
  pricePlots: Plot[];
  panes: PaneContent[];
  /** How many of the latest bars the view opens on; all when left out. */
  opensOn?: number;
  /** Candles, or boxes as wide as each bar's `volumeWidth` (every bar carries one). */
  barShape: BarShape;
}

/** The bar under the cursor, and the price at the cursor when it is on the price pane. */
export interface Hover {
  time: Time;
  cursorPrice: number | null;
}

/** Paints over the price pane, above the bars, each time the chart repaints. */
export type OverlayPainter = (context: CanvasRenderingContext2D) => void;

/** The prices at a pane's bottom and top. */
export interface PriceRange {
  from: number;
  to: number;
}

/** The price pane as drawings need it: its size, its two scales both ways, and a layer to paint on. */
export interface PricePane {
  size: () => { width: number; height: number };
  xOfBar: (position: number) => number | null;
  barAtX: (x: number) => number | null;
  yOfPrice: (price: number) => number | null;
  priceAtY: (y: number) => number | null;
  /** Sets what is painted over the bars; it survives every `show`. */
  setOverlay: (painter: OverlayPainter) => void;
  repaint: () => void;
  /** While held, a drag moves a drawing instead of panning the chart. */
  holdView: (held: boolean) => void;
  /** Whether the price scale is fitting itself to the bars on screen. */
  fitsItself: () => boolean;
  /** The prices at the pane's bottom and top, or null before a chart is shown. */
  priceRange: () => PriceRange | null;
  /** Shows these prices, and stops the scale fitting itself. */
  setPriceRange: (range: PriceRange) => void;
}

/** The chart engine as the rest of the library sees it (P2): no vendor type crosses this line. */
export interface ChartEngine {
  pricePane: PricePane;
  /**
   * Draws the content, replacing whatever was shown. `fit` shows every bar; `keep` leaves the
   * bars on screen where they were, for a change that isn't a new set of bars.
   */
  show: (content: ChartContent, view: 'fit' | 'keep') => void;
  /** Gives the shown chart this content's pane heights; its bars, plots and view stay as they are. */
  resize: (content: ChartContent) => void;
  /**
   * Puts the crosshair on the bar holding the time, as if hovered there, or takes it away for
   * null or a time before the first bar: how one chart of a grid follows another's cursor.
   */
  pointAt: (time: Time | null) => void;
  /** Calls the listener with the hovered bar, or null when the cursor leaves. */
  onHover: (listener: (hover: Hover | null) => void) => void;
  /** The bars on screen, as positions from the first bar, or null before a chart is shown. */
  visibleBars: () => BarRange | null;
  /** Shows these bar positions; they may reach past either end. */
  showBars: (range: BarRange) => void;
  /** Calls the listener whenever the view moves: a zoom, a scroll, or a redraw. */
  onViewMove: (listener: () => void) => void;
  /** Each pane's top edge in pixels from the chart's top: price, volume, then the content's panes. */
  paneTops: () => number[];
  destroy: () => void;
}

export const PRICE_PANE = 0;
export const VOLUME_PANE = 1;
export const FIRST_INDICATOR_PANE = 2;
