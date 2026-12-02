import { element } from './controls';

/** How long the pointer rests on a control before its tooltip shows, in milliseconds. */
const REST_MS = 350;
const GAP = 6;

/** Where the tooltip goes: beside a rail button, under any other control; kept inside the workbench. */
function place(tip: HTMLElement, target: HTMLElement, root: HTMLElement): void {
  const [box, frame] = [target.getBoundingClientRect(), root.getBoundingClientRect()];
  // The rail is a column at the left, unless a narrow container has opened it as a grid.
  const beside = target.closest('.cw-rail') !== null && target.closest('.cw-tools-open') === null;
  const left = beside ? box.right + GAP : box.left + box.width / 2 - tip.offsetWidth / 2;
  const top = beside ? box.top + box.height / 2 - tip.offsetHeight / 2 : box.bottom + GAP;
  const furthestLeft = frame.width - tip.offsetWidth - GAP;
  tip.style.left = `${Math.max(GAP, Math.min(left - frame.left, furthestLeft))}px`;
  tip.style.top = `${Math.max(GAP, top - frame.top)}px`;
}

function line(className: string, text: string): HTMLElement {
  const created = element('span', className);
  created.textContent = text;
  return created;
}

function fill(tip: HTMLElement, target: HTMLElement): void {
  const { tip: name = '', tipHint: hint } = target.dataset;
  const lines = [line('cw-tooltip-name', name)];
  if (hint) lines.push(line('cw-tooltip-hint', hint));
  tip.replaceChildren(...lines);
}

function tipTarget(event: Event): HTMLElement | null {
  const from = event.target instanceof Element ? event.target : null;
  return from?.closest<HTMLElement>('[data-tip]') ?? null;
}

/** One tooltip for the whole workbench, following whichever control the pointer or the keyboard is on. */
class Tooltip {
  readonly element = element('div', 'cw-tooltip');
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly root: HTMLElement) {
    this.element.setAttribute('role', 'tooltip');
    this.element.hidden = true;
  }

  showSoon = (event: Event): void => {
    const target = tipTarget(event);
    this.hide();
    if (target) this.timer = setTimeout(() => this.show(target), REST_MS);
  };

  hide = (): void => {
    clearTimeout(this.timer);
    this.element.hidden = true;
  };

  private show(target: HTMLElement): void {
    fill(this.element, target);
    this.element.hidden = false;
    place(this.element, target, this.root);
  }
}

const SHOWN_ON = ['pointerover', 'focusin'];
// A press, a key or leaving puts it away: it must never sit over what the reader is doing.
const HIDDEN_ON = ['pointerdown', 'pointerleave', 'focusout', 'keydown'];

/** Gives every named control its tooltip, on hover and on keyboard focus, until `signal` aborts. */
export function attachTooltips(root: HTMLElement, signal: AbortSignal): void {
  const tooltip = new Tooltip(root);
  root.append(tooltip.element);
  for (const shown of SHOWN_ON) root.addEventListener(shown, tooltip.showSoon, { signal });
  for (const hidden of HIDDEN_ON) root.addEventListener(hidden, tooltip.hide, { signal });
  signal.addEventListener('abort', tooltip.hide);
}
