import type { Dash, Drawing, DrawingStyle } from '../drawing/model';
import type { ColourOf } from '../theme';
import { button, element, setPressed } from './controls';

/** What the drawing bar asks for. */
export interface DrawingBarActions {
  restyle: (change: Partial<DrawingStyle>) => void;
  toggleLock: () => void;
  remove: () => void;
}

/** The bar for the selected drawing: colour, width, dash, lock and delete. */
export interface DrawingBar {
  element: HTMLElement;
  /** Shows the bar for the drawing, or hides it for none. */
  show: (drawing: Drawing | null) => void;
}

/** The colours a drawing can take: the default, then the eight series hues, by token name. */
export const DRAWING_COLOURS = [
  'drawing',
  'series-blue',
  'series-orange',
  'series-aqua',
  'series-yellow',
  'series-magenta',
  'series-green',
  'series-violet',
  'series-red',
];
const WIDTHS: DrawingStyle['width'][] = [1, 2, 3];
const DASH_LABELS: Record<Dash, string> = { solid: 'Solid', dashed: 'Dashed', dotted: 'Dotted' };
const COLOUR_WORDS = (token: string) =>
  token === 'drawing' ? 'Default colour' : token.replace('series-', '') + ' colour';

function swatch(token: string, colourOf: ColourOf, onPick: () => void): HTMLButtonElement {
  const created = button({ className: 'cw-swatch', label: COLOUR_WORDS(token) }, onPick);
  created.style.background = colourOf(token);
  return created;
}

function sample(className: string): HTMLElement {
  return element('span', `cw-line-sample ${className}`);
}

/** A group of buttons where one is chosen: returns the buttons keyed by their value. */
function choice<Value extends string | number>(
  values: Value[],
  make: (value: Value) => HTMLButtonElement,
): Map<Value, HTMLButtonElement> {
  return new Map(values.map((value) => [value, make(value)] as const));
}

/** The bar's buttons, grouped as they are kept in step with the drawing. */
interface BarButtons {
  colours: Map<string, HTMLButtonElement>;
  widths: Map<DrawingStyle['width'], HTMLButtonElement>;
  dashes: Map<Dash, HTMLButtonElement>;
  lock: HTMLButtonElement;
  remove: HTMLButtonElement;
}

function styleButton(label: string, sampleClass: string, onPick: () => void): HTMLButtonElement {
  const created = button({ className: 'cw-mini', label }, onPick);
  created.append(sample(sampleClass));
  return created;
}

const LOCK_SPEC = {
  className: 'cw-mini',
  label: 'Lock',
  hint: 'No moving or deleting',
  icon: 'lock',
};
const REMOVE_SPEC = { className: 'cw-mini', label: 'Delete this drawing', icon: 'trash' };
const DASHES = Object.keys(DASH_LABELS) as Dash[];

function barButtons(actions: DrawingBarActions, colourOf: ColourOf): BarButtons {
  const { restyle } = actions;
  const colourButton = (colour: string) => swatch(colour, colourOf, () => restyle({ colour }));
  const widthButton = (width: DrawingStyle['width']) =>
    styleButton(`Width ${width}`, `cw-width-${width}`, () => restyle({ width }));
  const dashButton = (dash: Dash) =>
    styleButton(DASH_LABELS[dash], `cw-dash-${dash}`, () => restyle({ dash }));
  return {
    colours: choice(DRAWING_COLOURS, colourButton),
    widths: choice(WIDTHS, widthButton),
    dashes: choice(DASHES, dashButton),
    lock: button(LOCK_SPEC, actions.toggleLock),
    remove: button(REMOVE_SPEC, actions.remove),
  };
}

/** Marks the buttons that match the drawing's style and lock. */
function showDrawing(buttons: BarButtons, drawing: Drawing): void {
  buttons.colours.forEach((each, token) => setPressed(each, token === drawing.style.colour));
  buttons.widths.forEach((each, width) => setPressed(each, width === drawing.style.width));
  buttons.dashes.forEach((each, dash) => setPressed(each, dash === drawing.style.dash));
  setPressed(buttons.lock, drawing.locked);
  buttons.remove.disabled = drawing.locked;
}

function barElement(buttons: BarButtons): HTMLElement {
  const bar = element('div', 'cw-drawing-bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Selected drawing');
  bar.hidden = true;
  const divider = () => element('span', 'cw-divider');
  const groups = [buttons.colours, buttons.widths, buttons.dashes].map((group) => [
    ...group.values(),
  ]);
  bar.append(...groups.flatMap((group) => [...group, divider()]), buttons.lock, buttons.remove);
  return bar;
}

export function createDrawingBar(actions: DrawingBarActions, colourOf: ColourOf): DrawingBar {
  const buttons = barButtons(actions, colourOf);
  const bar = barElement(buttons);
  const show = (drawing: Drawing | null) => {
    bar.hidden = drawing === null;
    if (drawing) showDrawing(buttons, drawing);
  };
  return { element: bar, show };
}
