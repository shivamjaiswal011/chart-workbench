import { label, type Shape } from '../shapes';
import { acceptsAnything, anchorAt, type Placement, type Tool } from './tool';

function textNoteShapes(placement: Placement): Shape[] {
  return [label(anchorAt(placement, 0), placement.text)];
}

export const TEXT_NOTE: Tool = {
  id: 'text-note',
  label: 'Text note',
  hint: 'Click a point, then type',
  clickCount: 1,
  accepts: acceptsAnything,
  shapes: textNoteShapes,
};
