import { extendedToRightEdge } from '../geometry';
import { formatPrice } from '../../format-values';
import { label, line, type Shape } from '../shapes';
import {
  acceptsAnything,
  anchorAt,
  areDistinctPoints,
  areOnDifferentBars,
  type PlacedAnchor,
  type Placement,
  type Tool,
} from './tool';

const LABEL_INSET = 6;
const LABEL_LIFT = 4;

function trendLineShapes(placement: Placement): Shape[] {
  const [first, second] = [anchorAt(placement, 0), anchorAt(placement, 1)];
  const [earlier, later] = first.bar <= second.bar ? [first, second] : [second, first];
  return [line(earlier, extendedToRightEdge(earlier, later, placement.pane.width))];
}

function segmentShapes(placement: Placement): Shape[] {
  return [line(anchorAt(placement, 0), anchorAt(placement, 1))];
}

function priceLabel(anchor: PlacedAnchor, x: number): Shape {
  return label({ x: x + LABEL_INSET, y: anchor.y - LABEL_LIFT }, formatPrice(anchor.price));
}

function horizontalLineShapes(placement: Placement): Shape[] {
  const anchor = anchorAt(placement, 0);
  const across = line({ x: 0, y: anchor.y }, { x: placement.pane.width, y: anchor.y });
  return [across, priceLabel(anchor, 0)];
}

function horizontalRayShapes(placement: Placement): Shape[] {
  const anchor = anchorAt(placement, 0);
  return [line(anchor, { x: placement.pane.width, y: anchor.y }), priceLabel(anchor, anchor.x)];
}

function verticalLineShapes(placement: Placement): Shape[] {
  const { x } = anchorAt(placement, 0);
  return [line({ x, y: 0 }, { x, y: placement.pane.height })];
}

export const TREND_LINE: Tool = {
  id: 'trend-line',
  label: 'Trend line',
  hint: 'Click two points; the line extends right',
  clickCount: 2,
  accepts: areOnDifferentBars,
  shapes: trendLineShapes,
};

export const SEGMENT: Tool = {
  id: 'segment',
  label: 'Segment',
  hint: 'Click two points for a line between them',
  clickCount: 2,
  accepts: areDistinctPoints,
  shapes: segmentShapes,
};

export const HORIZONTAL_LINE: Tool = {
  id: 'horizontal-line',
  label: 'Horizontal line',
  hint: 'Click once for a level across the chart',
  clickCount: 1,
  accepts: acceptsAnything,
  shapes: horizontalLineShapes,
};

export const HORIZONTAL_RAY: Tool = {
  id: 'horizontal-ray',
  label: 'Horizontal ray',
  hint: 'Click once for a level from that bar to the right',
  clickCount: 1,
  accepts: acceptsAnything,
  shapes: horizontalRayShapes,
};

export const VERTICAL_LINE: Tool = {
  id: 'vertical-line',
  label: 'Vertical line',
  hint: 'Click once to mark a bar',
  clickCount: 1,
  accepts: acceptsAnything,
  shapes: verticalLineShapes,
};
