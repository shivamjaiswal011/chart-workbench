import type { Links } from '../host-contract';
import { GRIDS, type Grid } from '../workspace/workspace-state';
import { button, element, setPressed } from './controls';
import { createPopover, openFrom } from './popover';

/** The grid button: the four grids, and the switches that link the charts (rules 7 and 18). */
export interface GridMenu {
  element: HTMLElement;
  showChosen: (grid: Grid) => void;
  showLinks: (links: Links) => void;
}

/** What the menu asks of the workspace. */
export interface GridMenuActions {
  pickGrid: (grid: Grid) => void;
  setLinks: (links: Links) => void;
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
  hint: 'How many charts show at once, and what they share',
  icon: 'grid-four',
};
const LINK_SPECS: Record<keyof Links, { label: string; hint: string; text: string }> = {
  timeframe: {
    label: 'Link timeframe',
    hint: 'A timeframe picked on one chart is picked on the others',
    text: 'Link timeframe',
  },
  zoom: {
    label: 'Link zoom',
    hint: 'Zooming or scrolling one chart moves the others to the same dates',
    text: 'Link zoom',
  },
};

function gridButtons(onPick: (grid: Grid) => void): Map<Grid, HTMLButtonElement> {
  const entries = GRIDS.map((grid) => {
    const spec = { className: 'cw-button', label: NAMES[grid], icon: `grid-${grid}` };
    return [grid, button(spec, () => onPick(grid))] as const;
  });
  return new Map(entries);
}

/** The two switches; each click flips its own link and keeps the other as shown. */
function linkButtons(setLinks: (links: Links) => void) {
  let shown: Links = { timeframe: false, zoom: false };
  const flip = (which: keyof Links) => setLinks({ ...shown, [which]: !shown[which] });
  const spec = (which: keyof Links) => ({ className: 'cw-button', ...LINK_SPECS[which] });
  const timeframe = button(spec('timeframe'), () => flip('timeframe'));
  const zoom = button(spec('zoom'), () => flip('zoom'));
  const show = (links: Links) => {
    shown = links;
    setPressed(timeframe, links.timeframe);
    setPressed(zoom, links.zoom);
  };
  return { elements: [timeframe, zoom], show };
}

export function createGridMenu(actions: GridMenuActions): GridMenu {
  const choices = element('div', 'cw-grid-choices');
  const linkRow = element('div', 'cw-link-choices');
  const list = createPopover('Grid', [choices, element('hr', 'cw-menu-rule'), linkRow]);
  const buttons = gridButtons((grid) => {
    list.hidePopover();
    actions.pickGrid(grid);
  });
  choices.append(...buttons.values());
  const links = linkButtons(actions.setLinks);
  linkRow.append(...links.elements);
  const opener = button(OPENER_SPEC, () => {});
  openFrom(opener, list);
  const holder = element('div', 'cw-menu-holder cw-grid-holder');
  holder.append(opener, list);
  const showChosen = (grid: Grid) =>
    buttons.forEach((each, kind) => setPressed(each, kind === grid));
  return { element: holder, showChosen, showLinks: links.show };
}
