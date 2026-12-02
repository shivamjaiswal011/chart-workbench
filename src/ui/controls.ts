import { iconMarkup } from './icons';

/** What a button shows and says: an icon or words, and the name a pointer or a screen reader gets. */
export interface ButtonSpec {
  className: string;
  /** The accessible name and the tooltip. */
  label: string;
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
  created.title = spec.label;
  created.setAttribute('aria-label', spec.label);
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
