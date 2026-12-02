import { iconMarkup } from './icons';

/** What a button shows and says: an icon or words, and the name a pointer or a screen reader gets. */
export interface ButtonSpec {
  className: string;
  /** The control's name: its accessible name and the tooltip's first line. */
  label: string;
  /** How it is used, in a few words: the tooltip's second line. */
  hint?: string;
  icon?: string;
  /** Visible words; an icon-only button leaves this out. */
  text?: string;
}

export function element(tag: string, className: string): HTMLElement {
  const created = document.createElement(tag);
  created.className = className;
  return created;
}

export function button(spec: ButtonSpec, onClick: () => void): HTMLButtonElement {
  const created = document.createElement('button');
  created.type = 'button';
  created.className = spec.className;
  created.setAttribute('aria-label', spec.label);
  // The tooltip is the library's own (ui/tooltip.ts): a native `title` shows late and unstyled.
  created.dataset.tip = spec.label;
  if (spec.hint) {
    created.dataset.tipHint = spec.hint;
    created.setAttribute('aria-description', spec.hint);
  }
  // innerHTML only ever takes the library's own icon markup; words go in as text.
  if (spec.icon) created.innerHTML = iconMarkup(spec.icon);
  if (spec.text) created.append(spec.text);
  created.addEventListener('click', onClick);
  return created;
}

/** Marks a toggle button as on or off, for the eye and for a screen reader. */
export function setPressed(target: HTMLButtonElement, pressed: boolean): void {
  target.classList.toggle('cw-on', pressed);
  target.setAttribute('aria-pressed', String(pressed));
}
