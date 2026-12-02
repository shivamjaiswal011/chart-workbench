import type { Anchor, Drawing, DrawingStyle } from './model';

const WIDTHS = [1, 2, 3];
const DASHES = ['solid', 'dashed', 'dotted'];

type Fields = Record<string, unknown>;

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null;
}

function isAnchor(value: unknown): value is Anchor {
  if (!isFields(value)) return false;
  const hasTime = typeof value.time === 'string' || typeof value.time === 'number';
  return hasTime && Number.isFinite(value.price) && Number.isFinite(value.barsPast);
}

function isStyle(value: unknown): value is DrawingStyle {
  if (!isFields(value) || typeof value.colour !== 'string') return false;
  return WIDTHS.includes(value.width as number) && DASHES.includes(value.dash as string);
}

function hasItsNames(value: Fields): boolean {
  return [value.id, value.tool, value.timeframe, value.text].every(
    (name) => typeof name === 'string',
  );
}

/**
 * Whether a stored value is a drawing the painter can take. The tool's name isn't checked:
 * a drawing of a tool this version doesn't know is kept, unpainted (drawings.md, edge cases).
 */
export function isDrawing(value: unknown): value is Drawing {
  if (!isFields(value) || !hasItsNames(value)) return false;
  const hasItsSwitches = typeof value.locked === 'boolean' && typeof value.hidden === 'boolean';
  const hasAnchors = Array.isArray(value.anchors) && value.anchors.every(isAnchor);
  return hasItsSwitches && hasAnchors && isStyle(value.style);
}
