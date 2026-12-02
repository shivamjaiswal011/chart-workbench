/** A position inside the price pane, in CSS pixels. */
export interface Point {
  x: number;
  y: number;
}

/** The line from `from` through `through`, carried on to x = `rightEdge`. */
export function extendedToRightEdge(from: Point, through: Point, rightEdge: number): Point {
  const slope = (through.y - from.y) / (through.x - from.x);
  return { x: rightEdge, y: from.y + slope * (rightEdge - from.x) };
}

/** The shortest distance from `point` to the segment between `from` and `to`. */
export function distanceToSegment(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point.x - from.x, point.y - from.y);
  const along = ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared;
  const clamped = Math.max(0, Math.min(1, along));
  return Math.hypot(point.x - (from.x + clamped * dx), point.y - (from.y + clamped * dy));
}

/** Whether `point` lies inside the polygon (ray casting; a point on an edge may read either way). */
export function isInsidePolygon(point: Point, corners: Point[]): boolean {
  let inside = false;
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % corners.length] as Point;
    const straddles = corner.y > point.y !== next.y > point.y;
    if (!straddles) return;
    const crossingX = corner.x + ((point.y - corner.y) / (next.y - corner.y)) * (next.x - corner.x);
    if (point.x < crossingX) inside = !inside;
  });
  return inside;
}

/** The shortest distance from `point` to the polygon: zero inside it. */
export function distanceToPolygon(point: Point, corners: Point[]): number {
  if (isInsidePolygon(point, corners)) return 0;
  const toEdges = corners.map((corner, index) =>
    distanceToSegment(point, corner, corners[(index + 1) % corners.length] as Point),
  );
  return Math.min(...toEdges);
}
