import type { Anchor, Time } from '../model';
import type { Point } from '../geometry';
import type { Shape } from '../shapes';

/** Where an anchor is on the chart's axes. */
export interface AxisPoint {
  price: number;
  /** The anchor's position on the time axis, counted in bars. */
  bar: number;
}

/** An anchor with where it falls on the screen as well. */
export interface PlacedAnchor extends Point, AxisPoint {
  /** The anchor's own time, where a tool reads it (a measure's calendar days). */
  time?: Time;
}

/** The price pane as a tool's rule sees it. */
export interface PaneView {
  width: number;
  height: number;
  yOfPrice: (price: number) => number;
}

/** Everything a tool's rule needs to return its shapes. */
export interface Placement {
  anchors: PlacedAnchor[];
  pane: PaneView;
  /** The drawing's text (a text note's words). */
  text: string;
}

/** A kind of drawing (P4): a declaration, with no click handling of its own. */
export interface Tool {
  id: string;
  label: string;
  hint: string;
  /** How many clicks place it. */
  clickCount: number;
  /** Whether the anchors clicked so far can stand (docs/algorithms/drawings.md, rule 4). */
  accepts: (anchors: AxisPoint[]) => boolean;
  /** The shapes for a full set of anchors. */
  shapes: (placement: Placement) => Shape[];
  /** Anchors the tool adds itself once the clicks are done (a position's target). */
  completed?: (clicked: Anchor[]) => Anchor[];
}

export const acceptsAnything = (): boolean => true;

/** Two anchors that aren't the same point; fewer than two always stand. */
export function areDistinctPoints(anchors: AxisPoint[]): boolean {
  const [first, second] = anchors;
  if (!first || !second) return true;
  return first.bar !== second.bar || first.price !== second.price;
}

/** Two anchors on different bars, so the line through them has a slope; fewer than two always stand. */
export function areOnDifferentBars(anchors: AxisPoint[]): boolean {
  const [first, second] = anchors;
  return !first || !second || first.bar !== second.bar;
}

/** Two anchors on different bars and at different prices; fewer than two always stand. */
export function spanAnArea(anchors: AxisPoint[]): boolean {
  const [first, second] = anchors;
  if (!first || !second) return true;
  return first.bar !== second.bar && first.price !== second.price;
}

/** The anchor a rule needs, which the registry guarantees by counting clicks. */
export function anchorAt(placement: Placement, index: number): PlacedAnchor {
  const anchor = placement.anchors[index];
  if (!anchor)
    throw new Error(`a tool's rule asked for anchor ${index + 1} of ${placement.anchors.length}`);
  return anchor;
}
