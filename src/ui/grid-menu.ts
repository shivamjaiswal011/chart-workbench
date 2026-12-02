import { GRIDS, type Grid } from '../workspace/workspace-state';
import { button, element, setPressed } from './controls';
import { createPopover, openFrom } from './popover';

/** The grid button and the four grids it offers (securities-grid-and-layouts.md, rule 7). */
export interface GridMenu {
  element: HTMLElement;
  showChosen: (grid: Grid) => void;
}

const NAMES: Record<Grid, string> = {
  one: 'One chart',
  'side-by-side': 'Two charts side by side',
  stacked: 'Two charts stacked',
  four: 'Four charts',
};
const OPENER_SPEC = {
  className: 'cw-button',
  label: 'Grid',
  hint: 'How many charts show at once',
  icon: 'grid-four',
};

function gridButtons(onPick: (grid: Grid) => void): Map<Grid, HTMLButtonElement> {
  const entries = GRIDS.map((grid) => {
    const spec = { className: 'cw-button', label: NAMES[grid], icon: `grid-${grid}` };
    return [grid, button(spec, () => onPick(grid))] as const;
  });
  return new Map(entries);
}

export function createGridMenu(onPick: (grid: Grid) => void): GridMenu {
  const choices = element('div', 'cw-grid-choices');
  const list = createPopover('Grid', [choices]);
  const buttons = gridButtons((grid) => {
    list.hidePopover();
    onPick(grid);
  });
  choices.append(...buttons.values());
  const opener = button(OPENER_SPEC, () => {});
  openFrom(opener, list);
  const holder = element('div', 'cw-menu-holder cw-grid-holder');
  holder.append(opener, list);
  const showChosen = (grid: Grid) =>
    buttons.forEach((each, kind) => setPressed(each, kind === grid));
  return { element: holder, showChosen };
}
