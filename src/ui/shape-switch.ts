import type { BarShape } from '../host-contract';
import { button, element, setPressed } from './controls';

/** The Candles | Volume width switch after the timeframes (ADR-0006). */
export interface ShapeSwitch {
  element: HTMLElement;
  /** Presses the chosen shape's button; hides the switch where the bars carry no widths. */
  show: (chosen: BarShape, offered: boolean) => void;
}

const SHAPES: { shape: BarShape; text: string; hint: string }[] = [
  { shape: 'candles', text: 'Candles', hint: 'Every bar the same width' },
  {
    shape: 'volumeWidth',
    text: 'Volume width',
    hint: 'Each bar as wide as its volume against its usual',
  },
];

export function createShapeSwitch(onPick: (shape: BarShape) => void): ShapeSwitch {
  const group = element('div', 'cw-timeframes');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Bar shape');
  const buttons = SHAPES.map(({ shape, text, hint }) => {
    const created = button({ className: 'cw-button', label: text, hint, text }, () =>
      onPick(shape),
    );
    return [shape, created] as const;
  });
  group.append(...buttons.map(([, created]) => created));
  const show = (chosen: BarShape, offered: boolean) => {
    group.hidden = !offered;
    buttons.forEach(([shape, created]) => setPressed(created, shape === chosen));
  };
  return { element: group, show };
}
