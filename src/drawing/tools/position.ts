import { formatMultiple, formatPercent } from '../../format-values';
import type { Anchor } from '../model';
import { band, boxCorners, label, line, type Shape } from '../shapes';
import { anchorAt, spanAnArea, type Placement, type Tool } from './tool';

/** The target a new position starts with, in multiples of its entry-to-stop distance. */
export const DEFAULT_REWARD_TO_RISK = 2;
const LABEL_INSET = 6;
const LABEL_LIFT = 4;

/** Entry and stop as clicked, with the target added on the other side of the entry. */
export function withDefaultTarget(clicked: Anchor[]): Anchor[] {
  const [entry, stop] = clicked;
  if (!entry || !stop) return clicked;
  const targetPrice = entry.price + (entry.price - stop.price) * DEFAULT_REWARD_TO_RISK;
  return [entry, stop, { ...stop, price: targetPrice }];
}

/** "Long · 2.0R · target +4.0% · stop −2.0%": the side, reward to risk, and both distances from the entry. */
export function positionSummary(entry: number, stop: number, target: number): string {
  const side = stop < entry ? 'Long' : 'Short';
  const rewardToRisk = (target - entry) / (entry - stop);
  const targetAway = formatPercent(target / entry - 1);
  const stopAway = formatPercent(stop / entry - 1);
  return `${side} · ${formatMultiple(rewardToRisk)}R · target ${targetAway} · stop ${stopAway}`;
}

function positionShapes(placement: Placement): Shape[] {
  const [entry, stop, target] = [
    anchorAt(placement, 0),
    anchorAt(placement, 1),
    anchorAt(placement, 2),
  ];
  const summary = positionSummary(entry.price, stop.price, target.price);
  return [
    band(boxCorners(entry, stop), 'down'),
    band(boxCorners(entry, { x: stop.x, y: target.y }), 'up'),
    line(entry, { x: stop.x, y: entry.y }),
    label({ x: Math.min(entry.x, stop.x) + LABEL_INSET, y: entry.y - LABEL_LIFT }, summary),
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
