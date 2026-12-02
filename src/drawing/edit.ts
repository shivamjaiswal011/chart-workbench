import { anchorForClick, axisPosition, type Timeline } from './anchor-position';
import type { Anchor, Drawing, DrawingStyle } from './model';

/** How far a drawing's body was dragged: whole bars along the axis, and a change in price. */
export interface Shift {
  bars: number;
  price: number;
}

/** The drawing with every anchor moved by the shift; an anchor the timeline can't place stays put. */
export function shifted(drawing: Drawing, shift: Shift, timeline: Timeline): Drawing {
  const anchors = drawing.anchors.map((anchor) => {
    const bar = axisPosition(anchor, timeline);
    if (bar === undefined) return anchor;
    return anchorForClick({ bar: bar + shift.bars, price: anchor.price + shift.price }, timeline);
  });
  return { ...drawing, anchors };
}

/** The drawing with one anchor replaced (a handle dragged). */
export function withAnchor(drawing: Drawing, index: number, anchor: Anchor): Drawing {
  return {
    ...drawing,
    anchors: drawing.anchors.map((existing, at) => (at === index ? anchor : existing)),
  };
}

export function restyled(drawing: Drawing, change: Partial<DrawingStyle>): Drawing {
  return { ...drawing, style: { ...drawing.style, ...change } };
}

/** The list with the drawing of that id replaced by `change(drawing)`. */
export function withChanged(
  drawings: Drawing[],
  id: string,
  change: (drawing: Drawing) => Drawing,
): Drawing[] {
  return drawings.map((drawing) => (drawing.id === id ? change(drawing) : drawing));
}

/** The list without the drawing of that id; a locked drawing stays (drawings.md, rule 7). */
export function withoutDrawing(drawings: Drawing[], id: string): Drawing[] {
  return drawings.filter((drawing) => drawing.id !== id || drawing.locked);
}

/** Whether moving the drawing is allowed. */
export function canMove(drawing: Drawing): boolean {
  return !drawing.locked;
}
