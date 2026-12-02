/** A bar's time as the host gave it: a date such as "2026-11-12", or a number where dates are hidden. */
export type Time = string | number;

/** One point of a drawing (docs/algorithms/drawings.md, "Inputs"). */
export interface Anchor {
  time: Time;
  price: number;
  /** Bars to the right of the last bar, when the reader clicked in the empty space there. */
  barsPast: number;
}

export type Dash = 'solid' | 'dashed' | 'dotted';

/** How a drawing is painted. `colour` names a token, so a theme change recolours it. */
export interface DrawingStyle {
  colour: string;
  width: 1 | 2 | 3;
  dash: Dash;
}

/** A mark the reader made with a tool. */
export interface Drawing {
  id: string;
  tool: string;
  /** The id of the timeframe it was drawn on: `barsPast` counts only there. */
  timeframe: string;
  anchors: Anchor[];
  style: DrawingStyle;
  locked: boolean;
  hidden: boolean;
  /** A text note's words; empty for every other tool. */
  text: string;
}

export const DEFAULT_STYLE: DrawingStyle = { colour: 'drawing', width: 2, dash: 'solid' };
