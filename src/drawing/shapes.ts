import type { Point } from './geometry';

/** Which colour a shape takes: the drawing's own, or the up or down colour its meaning needs. */
export type Tone = 'style' | 'up' | 'down';

export interface LineShape {
  kind: 'line';
  from: Point;
  to: Point;
  tone: Tone;
  /** Dashed whatever the drawing's style says (a measure). */
  alwaysDashed: boolean;
}

/** A filled area, painted at the band opacity. */
export interface BandShape {
  kind: 'band';
  corners: Point[];
  tone: Tone;
}

export interface LabelShape {
  kind: 'label';
  at: Point;
  text: string;
  align: 'start' | 'center';
  tone: Tone;
}

/** What a tool's rule returns for the screen. */
export type Shape = LineShape | BandShape | LabelShape;

/** The bare point of anything that has one: a tool passes anchors, which carry more. */
function pointOf({ x, y }: Point): Point {
  return { x, y };
}

export function line(from: Point, to: Point, tone: Tone = 'style'): LineShape {
  return { kind: 'line', from: pointOf(from), to: pointOf(to), tone, alwaysDashed: false };
}

export function dashedLine(from: Point, to: Point, tone: Tone): LineShape {
  return { kind: 'line', from: pointOf(from), to: pointOf(to), tone, alwaysDashed: true };
}

export function band(corners: Point[], tone: Tone = 'style'): BandShape {
  return { kind: 'band', corners: corners.map(pointOf), tone };
}

export function label(at: Point, text: string, tone: Tone = 'style'): LabelShape {
  return { kind: 'label', at: pointOf(at), text, align: 'start', tone };
}

export function centredLabel(at: Point, text: string, tone: Tone): LabelShape {
  return { kind: 'label', at: pointOf(at), text, align: 'center', tone };
}

/** The four corners of the box with `first` and `second` as opposite corners. */
export function boxCorners(first: Point, second: Point): Point[] {
  return [first, { x: second.x, y: first.y }, second, { x: first.x, y: second.y }];
}
