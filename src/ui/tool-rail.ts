import { TOOLS } from '../drawing/tools/registry';
import { button, element, setPressed } from './controls';

/** What the rail asks for when its buttons are pressed. */
export interface RailActions {
  armTool: (toolId: string) => void;
  toggleHidden: () => void;
  deleteAll: () => void;
}

/** The tool rail (a grid behind "Draw" on a narrow container), kept in step with the session. */
export interface ToolRail {
  element: HTMLElement;
  showArmed: (toolId: string | null) => void;
  showHidden: (hidden: boolean) => void;
  /** Whether there is anything to delete, and how many. */
  showCount: (count: number) => void;
}

function toolButtons(actions: RailActions): Map<string, HTMLButtonElement> {
  const entries = TOOLS.map((tool) => {
    const spec = {
      className: 'cw-rail-button',
      label: tool.label,
      hint: tool.hint,
      icon: tool.id,
    };
    return [tool.id, button(spec, () => actions.armTool(tool.id))] as const;
  });
  return new Map(entries);
}

const DELETE_SPEC = { className: 'cw-button', label: 'Delete all drawings', text: 'Delete' };
const KEEP_SPEC = { className: 'cw-button', label: 'Keep the drawings', text: 'Keep' };

/** "Delete 7 drawings? [Delete] [Keep]", asked in place of a dialog (design.md, "The chart surface"). */
function deleteConfirm(onDelete: () => void): { box: HTMLElement; ask: (count: number) => void } {
  const box = element('div', 'cw-confirm');
  box.hidden = true;
  const question = box.appendChild(element('span', ''));
  const close = () => {
    box.hidden = true;
  };
  const confirmed = () => {
    close();
    onDelete();
  };
  box.append(button(DELETE_SPEC, confirmed), button(KEEP_SPEC, close));
  const ask = (count: number) => {
    question.textContent = `Delete ${count} drawing${count === 1 ? '' : 's'}?`;
    box.hidden = false;
  };
  return { box, ask };
}

const HIDE_SPEC = {
  className: 'cw-rail-button cw-rail-apart',
  label: 'Hide all drawings',
  hint: 'Click again to show them',
  icon: 'hide',
};
const CLEAR_SPEC = { className: 'cw-rail-button', label: 'Delete all drawings', icon: 'trash' };

function railElement(children: HTMLElement[]): HTMLElement {
  const rail = element('div', 'cw-rail');
  rail.setAttribute('role', 'toolbar');
  rail.setAttribute('aria-label', 'Drawing tools');
  rail.append(...children);
  return rail;
}

export function createToolRail(actions: RailActions): ToolRail {
  const tools = toolButtons(actions);
  let count = 0;
  const confirm = deleteConfirm(actions.deleteAll);
  const hide = button(HIDE_SPEC, actions.toggleHidden);
  const clear = button(CLEAR_SPEC, () => confirm.ask(count));
  const showArmed = (toolId: string | null) =>
    tools.forEach((toolButton, id) => setPressed(toolButton, id === toolId));
  const showHidden = (hidden: boolean) => {
    setPressed(hide, hidden);
    for (const toolButton of tools.values()) toolButton.disabled = hidden;
  };
  const showCount = (next: number) => {
    count = next;
    clear.disabled = next === 0;
  };
  const rail = railElement([...tools.values(), hide, clear, confirm.box]);
  return { element: rail, showArmed, showHidden, showCount };
}
