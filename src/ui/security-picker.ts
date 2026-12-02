import type { Security } from '../host-contract';
import { matchCount, matchingSecurities } from '../securities/security-search';
import { button, element } from './controls';

/** The security button and the search list it opens (securities-grid-and-layouts.md, rule 1). */
export interface SecurityPicker {
  /** The button and its list, to place first in the top bar. */
  element: HTMLElement;
  /** Shows the name of the security the chart is on, or is loading. */
  showChosen: (security: Security) => void;
}

const GAP = 4;
const HIGHLIGHT = 'cw-highlighted';

function words(className: string, text: string): HTMLElement {
  const created = element('span', className);
  created.textContent = text;
  return created;
}

function securityRow(security: Security, onPick: (security: Security) => void): HTMLButtonElement {
  const row = element('button', 'cw-security-row') as HTMLButtonElement;
  row.type = 'button';
  row.append(words('cw-security-name', security.name));
  if (security.detail) row.append(words('cw-security-detail', security.detail));
  row.addEventListener('click', () => onPick(security));
  return row;
}

function searchField(): HTMLInputElement {
  const field = element('input', 'cw-menu-search') as HTMLInputElement;
  field.type = 'text';
  field.placeholder = 'Search securities';
  field.setAttribute('aria-label', 'Search securities');
  return field;
}

/** The list opens in the browser's top layer, so it is placed by hand under its button. */
function placeUnder(list: HTMLElement, opener: HTMLElement): void {
  const box = opener.getBoundingClientRect();
  const furthestLeft = window.innerWidth - list.offsetWidth - GAP;
  list.style.left = `${Math.max(GAP, Math.min(box.left, furthestLeft))}px`;
  list.style.top = `${box.bottom + GAP}px`;
}

function listElement(children: HTMLElement[]): HTMLElement {
  const list = element('div', 'cw-menu');
  list.setAttribute('popover', 'auto');
  list.setAttribute('aria-label', 'Securities');
  list.append(...children);
  return list;
}

/** The button with its list: typing filters, the arrows move the highlight, Enter takes it. */
class Picker implements SecurityPicker {
  readonly element = element('div', 'cw-menu-holder');
  private readonly opener = button(
    { className: 'cw-button cw-security-button', label: 'Security' },
    () => {},
  );
  private readonly search = searchField();
  private readonly rows = element('div', 'cw-menu-rows');
  private readonly count = element('div', 'cw-menu-empty');
  private readonly list = listElement([this.search, this.rows, this.count]);
  private shown: Security[] = [];
  private highlighted = 0;

  constructor(
    private readonly securities: Security[],
    private readonly onPick: (security: Security) => void,
  ) {
    // With one security there is nothing to pick: the button names it and doesn't open.
    if (securities.length > 1) this.opener.popoverTargetElement = this.list;
    this.list.addEventListener('toggle', this.opened);
    this.list.addEventListener('keydown', this.onKey);
    this.search.addEventListener('input', () => this.render());
    this.element.append(this.opener, this.list);
  }

  showChosen = (security: Security): void => {
    this.opener.textContent = security.name;
    this.opener.dataset.tipHint = security.detail ?? '';
  };

  private opened = (): void => {
    if (!this.list.matches(':popover-open')) return;
    placeUnder(this.list, this.opener);
    this.search.value = '';
    this.render();
    this.search.focus();
  };

  private onKey = (event: KeyboardEvent): void => {
    // The chart's own keys (Escape, Delete, undo) must not act while the reader is in the list.
    event.stopPropagation();
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) this.highlight(this.highlighted + step);
    else if (event.key === 'Enter') this.pick(this.shown[this.highlighted]);
    else return;
    event.preventDefault();
  };

  private pick = (security: Security | undefined): void => {
    if (!security) return;
    this.list.hidePopover();
    this.onPick(security);
  };

  private highlight(index: number): void {
    const rows = [...this.rows.children];
    this.highlighted = Math.max(0, Math.min(index, rows.length - 1));
    rows.forEach((row, at) => row.classList.toggle(HIGHLIGHT, at === this.highlighted));
    rows[this.highlighted]?.scrollIntoView({ block: 'nearest' });
  }

  private render(): void {
    const text = this.search.value;
    this.shown = matchingSecurities(this.securities, text);
    this.rows.replaceChildren(...this.shown.map((security) => securityRow(security, this.pick)));
    const matched = matchCount(this.securities, text);
    this.count.textContent =
      matched === 0
        ? `No security matches '${text.trim()}'.`
        : `${this.shown.length} of ${this.securities.length} securities`;
    this.highlight(0);
  }
}

export function createSecurityPicker(
  securities: Security[],
  onPick: (security: Security) => void,
): SecurityPicker {
  return new Picker(securities, onPick);
}
