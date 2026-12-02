import { formatPrice } from '../../format-values';
import { dashedLine, label, line, type Shape } from '../shapes';
import { anchorAt, type AxisPoint, type Placement, type Tool } from './tool';

/** How far back from the second anchor's price toward the first each level sits. */
export const RETRACEMENT_RATIOS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const LABEL_INSET = 6;
const LABEL_LIFT = 4;

function atDifferentPrices(anchors: AxisPoint[]): boolean {
  const [first, second] = anchors;
  return !first || !second || first.price !== second.price;
}

function levelShapes(placement: Placement, ratio: number): Shape[] {
  const [start, end] = [anchorAt(placement, 0), anchorAt(placement, 1)];
  const price = end.price + (start.price - end.price) * ratio;
  const y = placement.pane.yOfPrice(price);
  const [left, right] = [Math.min(start.x, end.x), Math.max(start.x, end.x)];
  return [
    line({ x: left, y }, { x: right, y }),
    label({ x: left + LABEL_INSET, y: y - LABEL_LIFT }, `${ratio} (${formatPrice(price)})`),
  ];
}

/** A level per ratio across the move's span, and a dashed line joining the move's two ends. */
function retracementShapes(placement: Placement): Shape[] {
  const move = dashedLine(anchorAt(placement, 0), anchorAt(placement, 1), 'style');
  return [move, ...RETRACEMENT_RATIOS.flatMap((ratio) => levelShapes(placement, ratio))];
}

export const FIBONACCI_RETRACEMENT: Tool = {
  id: 'fibonacci-retracement',
  label: 'Fibonacci retracement',
  hint: 'Click the start of a move, then its end',
  clickCount: 2,
  accepts: atDifferentPrices,
  shapes: retracementShapes,
};
