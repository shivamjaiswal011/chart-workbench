import { formatPercent, formatSignedPrice } from '../../format-values';
import { centredLabel, dashedLine, type Shape } from '../shapes';
import { anchorAt, areDistinctPoints, type PlacedAnchor, type Placement, type Tool } from './tool';

const LABEL_LIFT = 6;

/** "+10.00 (+10.0%) · 5 bars": the change, its share of the first price, and the bars between. */
export function measureSummary(from: PlacedAnchor, to: PlacedAnchor): string {
  const change = to.price - from.price;
  const bars = Math.abs(to.bar - from.bar);
  const percent = from.price === 0 ? '' : ` (${formatPercent(change / from.price)})`;
  return `${formatSignedPrice(change)}${percent} · ${bars} bar${bars === 1 ? '' : 's'}`;
}

function measureShapes(placement: Placement): Shape[] {
  const [from, to] = [anchorAt(placement, 0), anchorAt(placement, 1)];
  const tone = to.price >= from.price ? 'up' : 'down';
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - LABEL_LIFT };
  return [dashedLine(from, to, tone), centredLabel(middle, measureSummary(from, to), tone)];
}

export const MEASURE: Tool = {
  id: 'measure',
  label: 'Measure',
  hint: 'Click two points to read the move between them: price, percent, bars',
  clickCount: 2,
  accepts: areDistinctPoints,
  shapes: measureShapes,
};
