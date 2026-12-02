import type { Point } from '../geometry';
import { band, boxCorners, dashedLine, line, type Shape } from '../shapes';

const midway = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
import { anchorAt, areOnDifferentBars, spanAnArea, type Placement, type Tool } from './tool';

function rectangleShapes(placement: Placement): Shape[] {
  return [band(boxCorners(anchorAt(placement, 0), anchorAt(placement, 1)))];
}

function parallelChannelShapes(placement: Placement): Shape[] {
  const [start, end, offset] = [
    anchorAt(placement, 0),
    anchorAt(placement, 1),
    anchorAt(placement, 2),
  ];
  const slope = (end.y - start.y) / (end.x - start.x);
  const shift = offset.y - (start.y + slope * (offset.x - start.x));
  const parallelStart = { x: start.x, y: start.y + shift };
  const parallelEnd = { x: end.x, y: end.y + shift };
  return [
    band([start, end, parallelEnd, parallelStart]),
    line(start, end),
    line(parallelStart, parallelEnd),
    dashedLine(midway(start, parallelStart), midway(end, parallelEnd), 'style'),
  ];
}

export const RECTANGLE: Tool = {
  id: 'rectangle',
  label: 'Rectangle',
  hint: 'Click two opposite corners',
  clickCount: 2,
  accepts: spanAnArea,
  shapes: rectangleShapes,
};

export const PARALLEL_CHANNEL: Tool = {
  id: 'parallel-channel',
  label: 'Parallel channel',
  hint: 'Click two points for one side, then a third for the other',
  clickCount: 3,
  accepts: areOnDifferentBars,
  shapes: parallelChannelShapes,
};
