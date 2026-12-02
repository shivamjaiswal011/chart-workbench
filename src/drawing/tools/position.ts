import { formatMultiple, formatPercent, formatPrice } from '../../format-values';
import type { Anchor } from '../model';
import { band, boxCorners, label, line, type Shape } from '../shapes';
import { anchorAt, spanAnArea, type PlacedAnchor, type Placement, type Tool } from './tool';

/** The target a new position starts with, in multiples of its entry-to-stop distance. */
export const DEFAULT_REWARD_TO_RISK = 2;
const LABEL_INSET = 6;
const LABEL_LIFT = 4;
const LABEL_DROP = 13;

/** Entry and stop as clicked, with the target added on the other side of the entry. */
export function withDefaultTarget(clicked: Anchor[]): Anchor[] {
  const [entry, stop] = clicked;
  if (!entry || !stop) return clicked;
  const targetPrice = entry.price + (entry.price - stop.price) * DEFAULT_REWARD_TO_RISK;
  return [entry, stop, { ...stop, price: targetPrice }];
}

/** "Long · 2.0R": the side, and the reward for each unit risked. */
export function positionSummary(entry: number, stop: number, target: number): string {
  const side = stop < entry ? 'Long' : 'Short';
  return `${side} · ${formatMultiple((target - entry) / (entry - stop))}R`;
}

/** "Target 104.00 (+4.0%)": a level's price and its distance from the entry. */
export function levelSummary(name: string, level: number, entry: number): string {
  return `${name} ${formatPrice(level)} (${formatPercent(level / entry - 1)})`;
}

/** A label at a band's outer edge: above it when the edge is above the entry, else below. */
function edgeLabel(edge: PlacedAnchor, entry: PlacedAnchor, text: string): Shape {
  const x = Math.min(entry.x, edge.x) + LABEL_INSET;
  const y = edge.y < entry.y ? edge.y - LABEL_LIFT : edge.y + LABEL_DROP;
  return label({ x, y }, text);
}

function positionShapes(placement: Placement): Shape[] {
  const [entry, stop, target] = [
    anchorAt(placement, 0),
    anchorAt(placement, 1),
    anchorAt(placement, 2),
  ];
  const entryLabelAt = { x: Math.min(entry.x, stop.x) + LABEL_INSET, y: entry.y - LABEL_LIFT };
  return [
    band(boxCorners(entry, stop), 'down'),
    band(boxCorners(entry, { x: stop.x, y: target.y }), 'up'),
    line(entry, { x: stop.x, y: entry.y }),
    label(entryLabelAt, positionSummary(entry.price, stop.price, target.price)),
    edgeLabel({ ...target, x: stop.x }, entry, levelSummary('Target', target.price, entry.price)),
    edgeLabel(stop, entry, levelSummary('Stop', stop.price, entry.price)),
  ];
}

export const POSITION: Tool = {
  id: 'position',
  label: 'Position',
  hint: 'Click the entry, then the stop; drag the target. Long when the stop is below',
  clickCount: 2,
  accepts: spanAnArea,
  shapes: positionShapes,
  completed: withDefaultTarget,
};
