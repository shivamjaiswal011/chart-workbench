import { distanceToPolygon, distanceToSegment, type Point } from './geometry';
import { boxCorners, type LabelShape, type Shape } from './shapes';

/** How close a click must be to a drawing to select it, in pixels. */
export const HIT_PIXELS = 6;

/** A label's size on screen, which only the painter can measure. */
export type LabelSize = (text: string) => { width: number; height: number };

/** One drawing's shapes as painted, for a click to be tested against. */
export interface PaintedDrawing {
  id: string;
  shapes: Shape[];
}

function labelCorners(shape: LabelShape, sizeOf: LabelSize): Point[] {
  const { width, height } = sizeOf(shape.text);
  const left = shape.align === 'center' ? shape.at.x - width / 2 : shape.at.x;
  // A label's point is its baseline, so its box sits above it.
  return boxCorners({ x: left, y: shape.at.y - height }, { x: left + width, y: shape.at.y });
}

function distanceToShape(click: Point, shape: Shape, sizeOf: LabelSize): number {
  if (shape.kind === 'line') return distanceToSegment(click, shape.from, shape.to);
  if (shape.kind === 'band') return distanceToPolygon(click, shape.corners);
  return distanceToPolygon(click, labelCorners(shape, sizeOf));
}

/**
 * The id of the drawing nearest the click within HIT_PIXELS, or undefined. Drawings are given
 * in the order drawn; a tie goes to the later one (docs/algorithms/drawings.md, rule 6).
 */
export function nearestDrawing(
  painted: PaintedDrawing[],
  click: Point,
  sizeOf: LabelSize,
): string | undefined {
  let nearestId: string | undefined;
  let nearestDistance = HIT_PIXELS;
  for (const drawing of painted) {
    const distance = Math.min(
      ...drawing.shapes.map((shape) => distanceToShape(click, shape, sizeOf)),
    );
    if (distance > nearestDistance) continue;
    nearestId = drawing.id;
    nearestDistance = distance;
  }
  return nearestId;
}
