import { formatPercent, formatSignedPrice } from '../../format-values';
import type { Time } from '../model';
import { arrow, band, boxCorners, centredLabel, type Shape, type Tone } from '../shapes';
import { anchorAt, areDistinctPoints, type PlacedAnchor, type Placement, type Tool } from './tool';

const LABEL_GAP = 6;
const LINE_HEIGHT = 14;
const DAY_MS = 86_400_000;

/** "+10.00 (+10.0%)": the price change and its share of the first price. */
export function measuredPrice(from: PlacedAnchor, to: PlacedAnchor): string {
  const change = to.price - from.price;
  const percent = from.price === 0 ? '' : ` (${formatPercent(change / from.price)})`;
  return formatSignedPrice(change) + percent;
}

/** Calendar days between two dated bars; undefined where the bars carry numbers, not dates. */
function daysBetween(from: Time | undefined, to: Time | undefined): number | undefined {
  if (typeof from !== 'string' || typeof to !== 'string') return undefined;
  const days = Math.abs(Date.parse(to) - Date.parse(from)) / DAY_MS;
  return Number.isNaN(days) ? undefined : Math.round(days);
}

const counted = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`;

/** "5 bars, 7 days": the bars between, and the calendar days where the bars have dates. */
export function measuredSpan(from: PlacedAnchor, to: PlacedAnchor): string {
  const bars = counted(Math.abs(to.bar - from.bar), 'bar');
  const days = daysBetween(from.time, to.time);
  return days === undefined ? bars : `${bars}, ${counted(days, 'day')}`;
}

/** The two lines of words: above the box for a rise, below it for a fall, as TradingView places them. */
function measureLabels(from: PlacedAnchor, to: PlacedAnchor, tone: Tone): Shape[] {
  const x = (from.x + to.x) / 2;
  const top = Math.min(from.y, to.y);
  const bottom = Math.max(from.y, to.y);
  const firstLine =
    tone === 'up' ? top - LABEL_GAP - LINE_HEIGHT : bottom + LABEL_GAP + LINE_HEIGHT;
  return [
    centredLabel({ x, y: firstLine }, measuredPrice(from, to), tone),
    centredLabel({ x, y: firstLine + LINE_HEIGHT }, measuredSpan(from, to), tone),
  ];
}

function measureShapes(placement: Placement): Shape[] {
  const [from, to] = [anchorAt(placement, 0), anchorAt(placement, 1)];
  const tone = to.price >= from.price ? 'up' : 'down';
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  return [
    band(boxCorners(from, to), tone),
    ...arrow({ x: middle.x, y: from.y }, { x: middle.x, y: to.y }, tone),
    ...arrow({ x: from.x, y: middle.y }, { x: to.x, y: middle.y }, tone),
    ...measureLabels(from, to, tone),
  ];
}

export const MEASURE: Tool = {
  id: 'measure',
  label: 'Measure',
  hint: 'Click two points: a box reads the price move in value and percent, and the time in bars and days',
  clickCount: 2,
  accepts: areDistinctPoints,
  shapes: measureShapes,
};
