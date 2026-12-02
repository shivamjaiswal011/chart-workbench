import { button, element, setPressed } from './controls';

/** What the top bar asks for when its buttons are pressed. */
export interface TopBarActions {
  undo: () => void;
  redo: () => void;
  toggleMagnet: () => void;
  toggleTools: () => void;
}

/** The top bar: for now the Draw button (narrow containers), undo, redo and the magnet. */
export interface TopBar {
  element: HTMLElement;
  showHistory: (state: { canUndo: boolean; canRedo: boolean }) => void;
  showMagnet: (on: boolean) => void;
}

const MAGNET_LABEL = 'Magnet: a click near a bar’s high or low lands on it';
const DRAW_SPEC = {
  className: 'cw-button cw-draw-button',
  label: 'Drawing tools',
  icon: 'draw',
  text: 'Draw',
};
const UNDO_SPEC = { className: 'cw-button', label: 'Undo', icon: 'undo' };
const REDO_SPEC = { className: 'cw-button', label: 'Redo', icon: 'redo' };
const MAGNET_SPEC = { className: 'cw-button', label: MAGNET_LABEL, icon: 'magnet', text: 'Magnet' };

function barElement(children: HTMLElement[]): HTMLElement {
  const bar = element('div', 'cw-top-bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Chart');
  bar.append(...children);
  return bar;
}

export function createTopBar(actions: TopBarActions): TopBar {
  const draw = button(DRAW_SPEC, actions.toggleTools);
  const undo = button(UNDO_SPEC, actions.undo);
  const redo = button(REDO_SPEC, actions.redo);
  const magnet = button(MAGNET_SPEC, actions.toggleMagnet);
  const showHistory = ({ canUndo, canRedo }: { canUndo: boolean; canRedo: boolean }) => {
    undo.disabled = !canUndo;
    redo.disabled = !canRedo;
  };
  const bar = barElement([draw, element('span', 'cw-spacer'), undo, redo, magnet]);
  return { element: bar, showHistory, showMagnet: (on) => setPressed(magnet, on) };
}
