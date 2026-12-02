import {
  menuGroups,
  unavailableReason,
  type IndicatorSet,
  type MenuGroup,
} from '../chart/indicator-set';
import type { Indicator, Timeframe } from '../host-contract';
import { button, element } from './controls';

/** What the menu's ticks and reasons are read from. */
export interface MenuContext {
  set: IndicatorSet;
  timeframe: Timeframe;
}

/** The Indicators button and the list it opens (docs/algorithms/indicators.md, rules 2 to 5). */
export interface IndicatorsMenu {
  /** The button and its list, to place in the top bar; hidden when the host has no indicators. */
  element: HTMLElement;
  /** Brings the ticks and the reasons in line with the set and the timeframe. */
  show: (context: MenuContext) => void;
}

const BUTTON_SPEC = {
  className: 'cw-button',
  label: 'Indicators',
  hint: 'Add or remove what is read with the price',
  icon: 'indicators',
  text: 'Indicators',
};
const GAP = 4;

function text(tag: string, className: string, words: string): HTMLElement {
  const created = element(tag, className);
  created.textContent = words;
  return created;
}

/** One indicator's row: a tick, its name, and why it has nothing to draw on this timeframe. */
function menuRow(
  indicator: Indicator,
  context: MenuContext,
  onToggle: (id: string) => void,
): HTMLElement {
  const row = element('label', 'cw-menu-row');
  const tick = document.createElement('input');
  tick.type = 'checkbox';
  tick.dataset.indicator = indicator.id;
  tick.checked = context.set.some((choice) => choice.id === indicator.id);
  tick.addEventListener('change', () => onToggle(indicator.id));
  const hasPlots = (indicator.plots[context.timeframe.id]?.length ?? 0) > 0;
  row.append(tick, text('span', 'cw-menu-name', indicator.name));
  if (!hasPlots)
    row.append(text('span', 'cw-menu-reason', unavailableReason(indicator, context.timeframe)));
  return row;
}

function groupElements(
  group: MenuGroup,
  context: MenuContext,
  onToggle: (id: string) => void,
): HTMLElement[] {
  const heading = text('div', 'cw-menu-family', group.family);
  return [heading, ...group.indicators.map((indicator) => menuRow(indicator, context, onToggle))];
}

function searchField(): HTMLInputElement {
  const field = element('input', 'cw-menu-search') as HTMLInputElement;
  // Plain text, not `search`: a search field takes the first Escape to clear itself, so the
  // list would need two to close.
  field.type = 'text';
  field.placeholder = 'Search indicators';
  field.setAttribute('aria-label', 'Search indicators');
  return field;
}

/** The list opens in the browser's top layer, so it is placed by hand under its button. */
function placeUnder(list: HTMLElement, opener: HTMLElement): void {
  const box = opener.getBoundingClientRect();
  const furthestLeft = window.innerWidth - list.offsetWidth - GAP;
  list.style.left = `${Math.max(GAP, Math.min(box.left, furthestLeft))}px`;
  list.style.top = `${box.bottom + GAP}px`;
}

function listElement(search: HTMLInputElement, rows: HTMLElement): HTMLElement {
  const list = element('div', 'cw-menu');
  list.setAttribute('popover', 'auto');
  list.setAttribute('aria-label', 'Indicators');
  list.append(search, rows);
  // The chart's own keys (Escape, Delete, undo) must not act while the reader is in the list.
  list.addEventListener('keydown', (event) => event.stopPropagation());
  return list;
}

/** The button with its list; the list is redrawn whenever the set, the timeframe or the search changes. */
class Menu implements IndicatorsMenu {
  readonly element = element('div', 'cw-menu-holder');
  private readonly search = searchField();
  private readonly rows = element('div', 'cw-menu-rows');
  private context: MenuContext | undefined;

  constructor(
    private readonly indicators: Indicator[],
    private readonly onToggle: (id: string) => void,
  ) {
    const list = listElement(this.search, this.rows);
    const opener = button(BUTTON_SPEC, () => {});
    opener.popoverTargetElement = list;
    list.addEventListener('toggle', () => placeUnder(list, opener));
    this.search.addEventListener('input', () => this.render());
    this.element.hidden = indicators.length === 0;
    this.element.append(opener, list);
  }

  show = (context: MenuContext): void => {
    const sameTimeframe = this.context?.timeframe === context.timeframe;
    this.context = context;
    // A tick changes only the ticks: rebuilding the rows would take the keyboard's focus off the
    // row just ticked. The reasons change with the timeframe, so then the rows are rebuilt.
    if (sameTimeframe) this.syncTicks(context);
    else this.render();
  };

  private syncTicks({ set }: MenuContext): void {
    for (const tick of this.rows.querySelectorAll<HTMLInputElement>('input[data-indicator]')) {
      tick.checked = set.some((choice) => choice.id === tick.dataset.indicator);
    }
  }

  private render(): void {
    const { context } = this;
    if (!context) return;
    const groups = menuGroups(this.indicators, this.search.value);
    const rows = groups.flatMap((group) => groupElements(group, context, this.onToggle));
    const empty = text('div', 'cw-menu-empty', `No indicator named '${this.search.value.trim()}'.`);
    this.rows.replaceChildren(...(rows.length > 0 ? rows : [empty]));
  }
}

export function createIndicatorsMenu(
  indicators: Indicator[],
  onToggle: (id: string) => void,
): IndicatorsMenu {
  return new Menu(indicators, onToggle);
}
