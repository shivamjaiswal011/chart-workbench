import { findLayout, nameProblem, type Layout } from '../workspace/workspace-state';
import { button, element } from './controls';
import { createPopover, openFrom } from './popover';

/** What the layouts menu asks for (securities-grid-and-layouts.md, rule 14). */
export interface LayoutActions {
  switchTo: (name: string) => void;
  /** Saves over the current layout. */
  save: () => void;
  saveAs: (name: string) => void;
  remove: (name: string) => void;
}

/** What the menu shows. */
export interface LayoutsShown {
  layouts: Layout[];
  /** The saved layout the charts came from; null when unsaved. */
  current: string | null;
  /** Whether the charts differ from that layout. */
  changed: boolean;
}

/** The layouts button and its list. */
export interface LayoutsMenu {
  element: HTMLElement;
  show: (shown: LayoutsShown) => void;
}

const UNSAVED = 'Unsaved';

function words(className: string, text: string): HTMLElement {
  const created = element('span', className);
  created.textContent = text;
  return created;
}

function plainButton(text: string, onClick: () => void): HTMLButtonElement {
  return button({ className: 'cw-button', label: text, text }, onClick);
}

/** A question asked in the row itself, never in a dialog: "Delete 'A'? [Delete] [Keep]". */
function question(text: string, yes: HTMLButtonElement, no: HTMLButtonElement): HTMLElement {
  const row = element('div', 'cw-layout-row');
  row.append(words('cw-layout-question', text), yes, no);
  return row;
}

/** The button with its list; what is asked in place (a delete, a name, a replace) is the menu's own state. */
class Menu implements LayoutsMenu {
  readonly element = element('div', 'cw-menu-holder');
  private readonly opener = button(
    { className: 'cw-button', label: 'Saved layouts', icon: 'layouts' },
    () => {},
  );
  private readonly name = words('cw-layout-current', UNSAVED);
  private readonly body = element('div', 'cw-layout-body');
  private readonly list = createPopover('Saved layouts', [this.body]);
  private shown: LayoutsShown = { layouts: [], current: null, changed: false };
  private deleting: string | null = null;
  private naming: 'no' | 'typing' | 'replacing' = 'no';
  private typed = '';

  constructor(private readonly actions: LayoutActions) {
    this.opener.append(this.name);
    openFrom(this.opener, this.list);
    this.list.addEventListener('toggle', () => this.reset());
    this.element.append(this.opener, this.list);
  }

  show = (shown: LayoutsShown): void => {
    this.shown = shown;
    this.name.textContent = shown.current ?? UNSAVED;
    this.render();
  };

  private reset(): void {
    Object.assign(this, { deleting: null, naming: 'no', typed: '' });
    this.render();
  }

  private render(): void {
    const rows = this.shown.layouts.map((layout) => this.layoutRow(layout));
    const none = words('cw-menu-empty', 'No saved layouts yet.');
    this.body.replaceChildren(
      ...(rows.length > 0 ? rows : [none]),
      element('hr', 'cw-menu-rule'),
      ...this.saving(),
    );
  }

  private layoutRow(layout: Layout): HTMLElement {
    if (this.deleting === layout.name) return this.deleteQuestion(layout.name);
    const row = element('div', 'cw-layout-row');
    const open = plainButton(layout.name, () =>
      this.close(() => this.actions.switchTo(layout.name)),
    );
    open.classList.add('cw-layout-open');
    open.classList.toggle('cw-on', layout.name === this.shown.current);
    const remove = button(
      { className: 'cw-mini', label: `Delete ${layout.name}`, icon: 'trash' },
      () => {
        this.deleting = layout.name;
        this.render();
      },
    );
    row.append(open, remove);
    return row;
  }

  private deleteQuestion(name: string): HTMLElement {
    const yes = plainButton('Delete', () => this.actions.remove(name));
    return question(
      `Delete "${name}"?`,
      yes,
      plainButton('Keep', () => this.reset()),
    );
  }

  /** Save, and Save as with the field or the question it leads to. */
  private saving(): HTMLElement[] {
    if (this.naming === 'replacing') return [this.replaceQuestion()];
    if (this.naming === 'typing') return this.nameField();
    const save = plainButton('Save', () => this.close(this.actions.save));
    save.disabled = this.shown.current === null || !this.shown.changed;
    const saveAs = plainButton('Save as…', () => {
      this.naming = 'typing';
      this.render();
    });
    const row = element('div', 'cw-layout-row');
    row.append(save, saveAs);
    return [row];
  }

  private nameField(): HTMLElement[] {
    const field = element('input', 'cw-menu-search') as HTMLInputElement;
    Object.assign(field, { type: 'text', placeholder: 'Name this layout', value: this.typed });
    field.setAttribute('aria-label', 'Layout name');
    const problem = words('cw-menu-empty', '');
    const submit = () => {
      this.typed = field.value;
      problem.textContent = nameProblem(field.value) ?? '';
      if (!problem.textContent) this.saveTyped();
    };
    field.addEventListener('keydown', (event) => event.key === 'Enter' && submit());
    const row = element('div', 'cw-layout-row');
    row.append(field, plainButton('Save', submit));
    setTimeout(() => field.focus(), 0);
    return [row, problem];
  }

  /** Saves under the typed name, asking first when a layout already has it (rule 14). */
  private saveTyped(): void {
    if (findLayout(this.shown.layouts, this.typed)) {
      this.naming = 'replacing';
      this.render();
    } else this.close(() => this.actions.saveAs(this.typed));
  }

  private replaceQuestion(): HTMLElement {
    const existing = findLayout(this.shown.layouts, this.typed)?.name ?? this.typed.trim();
    const yes = plainButton('Replace', () => this.close(() => this.actions.saveAs(this.typed)));
    return question(
      `Replace "${existing}"?`,
      yes,
      plainButton('Keep', () => this.reset()),
    );
  }

  private close(then: () => void): void {
    this.list.hidePopover();
    then();
  }
}

export function createLayoutsMenu(actions: LayoutActions): LayoutsMenu {
  return new Menu(actions);
}
