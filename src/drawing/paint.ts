import type { LabelSize } from './hit-test';
import type { Dash, DrawingStyle } from './model';
import type { SceneItem } from './scene';
import type { Shape, Tone } from './shapes';
import type { ColourOf } from '../theme';
import { withOpacity } from '../theme';

/** The resolved look drawings are painted with (P5). */
export interface DrawingLook {
  colourOf: ColourOf;
  bandOpacity: number;
  handleRadius: number;
  font: string;
  textSize: number;
}

const DASHES: Record<Dash, number[]> = { solid: [], dashed: [6, 4], dotted: [2, 3] };
const MEASURE_DASH = [5, 4];
const OUTLINE_WIDTH = 1;
const LABEL_PADDING = 2;
const TONE_TOKEN: Record<Exclude<Tone, 'style'>, string> = { up: 'up', down: 'down' };

function colourFor(tone: Tone, style: DrawingStyle, look: DrawingLook): string {
  return look.colourOf(tone === 'style' ? style.colour : TONE_TOKEN[tone]);
}

function tracePolygon(
  context: CanvasRenderingContext2D,
  corners: { x: number; y: number }[],
): void {
  context.beginPath();
  corners.forEach((corner, index) =>
    index === 0 ? context.moveTo(corner.x, corner.y) : context.lineTo(corner.x, corner.y),
  );
  context.closePath();
}

/** A canvas being painted on with a look. */
interface Brush {
  context: CanvasRenderingContext2D;
  look: DrawingLook;
}

/** A label on the legend's backing, so its words stay readable where they cross the bars. */
function paintLabel(
  { context, look }: Brush,
  shape: Extract<Shape, { kind: 'label' }>,
  colour: string,
): void {
  const width = context.measureText(shape.text).width;
  const left = shape.align === 'center' ? shape.at.x - width / 2 : shape.at.x;
  context.fillStyle = look.colourOf('legend-backing');
  context.fillRect(
    left - LABEL_PADDING,
    shape.at.y - look.textSize,
    width + LABEL_PADDING * 2,
    look.textSize + LABEL_PADDING * 2,
  );
  context.fillStyle = colour;
  context.textAlign = shape.align;
  context.fillText(shape.text, shape.at.x, shape.at.y);
}

/** A filled area at the band opacity, with a thin solid outline. */
function paintBand(
  { context, look }: Brush,
  shape: Extract<Shape, { kind: 'band' }>,
  colour: string,
): void {
  tracePolygon(context, shape.corners);
  context.fillStyle = withOpacity(colour, look.bandOpacity);
  context.fill();
  context.lineWidth = OUTLINE_WIDTH;
  context.setLineDash([]);
  context.stroke();
}

function paintLine(
  { context }: Brush,
  shape: Extract<Shape, { kind: 'line' }>,
  style: DrawingStyle,
): void {
  context.lineWidth = style.width;
  context.setLineDash(shape.alwaysDashed ? MEASURE_DASH : DASHES[style.dash]);
  context.beginPath();
  context.moveTo(shape.from.x, shape.from.y);
  context.lineTo(shape.to.x, shape.to.y);
  context.stroke();
}

/** One shape in the drawing's style, in the colour its tone asks for. */
function paintShape(brush: Brush, shape: Shape, style: DrawingStyle): void {
  const colour = colourFor(shape.tone, style, brush.look);
  brush.context.strokeStyle = colour;
  brush.context.fillStyle = colour;
  if (shape.kind === 'label') paintLabel(brush, shape, colour);
  else if (shape.kind === 'band') paintBand(brush, shape, colour);
  else paintLine(brush, shape, style);
}

function paintHandles({ context, look }: Brush, item: SceneItem): void {
  context.setLineDash([]);
  context.lineWidth = 2;
  context.strokeStyle = look.colourOf('action');
  context.fillStyle = look.colourOf('canvas');
  for (const handle of item.handles) {
    context.beginPath();
    context.arc(handle.x, handle.y, look.handleRadius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }
}

/** What is painted: the items, and which of them is selected. */
export interface Painting {
  items: SceneItem[];
  selectedId: string | null;
}

/** Paints every item, and the handles of the selected one on top. */
export function paintScene(
  context: CanvasRenderingContext2D,
  painting: Painting,
  look: DrawingLook,
): void {
  const brush = { context, look };
  context.save();
  context.font = `${look.textSize}px ${look.font}`;
  painting.items.forEach((item) =>
    item.shapes.forEach((shape) => paintShape(brush, shape, item.drawing.style)),
  );
  const selected = painting.items.find((item) => item.id === painting.selectedId);
  if (selected) paintHandles(brush, selected);
  context.restore();
}

/** Measures a label as the painter draws it, for the hit test. */
export function labelSizer(look: DrawingLook): LabelSize {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) throw new Error('chart-workbench: this browser has no 2D canvas');
  context.font = `${look.textSize}px ${look.font}`;
  return (text) => ({ width: context.measureText(text).width, height: look.textSize });
}
