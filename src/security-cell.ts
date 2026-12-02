import { startingSet } from './chart/indicator-set';
import { chosenTimeframe } from './chart/timeframe-choice';
import type { ViewMemory } from './chart/view-memory';
import { ChartController } from './chart-controller';
import { ChartInputError } from './chart-input-error';
import type { CatalogueHost, ChartInput, Security } from './host-contract';
import type { KeyValueStorage } from './page-storage';
import { SecurityLoads, type LoadOutcome } from './securities/security-loads';
import { button, element } from './ui/controls';
import { createSecurityPicker, type SecurityPicker } from './ui/security-picker';
import { assertChartInput } from './validate-chart-input';

/** What a cell is built from. */
export interface CellSetup {
  root: HTMLElement;
  host: CatalogueHost;
  storage: KeyValueStorage | null;
  memory: ViewMemory;
}

const LOADING = 'cw-loading';

function child(parent: HTMLElement, className: string): HTMLElement {
  return parent.appendChild(element('div', className));
}

/** The loaded input, or why it can't be drawn: the host's rejection, or the field that is wrong. */
function checked(outcome: LoadOutcome): LoadOutcome {
  if (outcome.status !== 'loaded') return outcome;
  try {
    assertChartInput(outcome.input);
    return outcome;
  } catch (error) {
    if (!(error instanceof ChartInputError)) throw error;
    return { status: 'failed', message: error.message };
  }
}

/**
 * One chart of a catalogue host: it shows a security, and its picker changes which
 * (securities-grid-and-layouts.md, rules 1 to 6).
 */
export class SecurityCell {
  private readonly picker: SecurityPicker;
  private readonly loads: SecurityLoads;
  private readonly status: HTMLElement;
  /** The chart or the message being shown, and what takes it down. */
  private view: { element: HTMLElement; destroy: () => void } | undefined;

  constructor(private readonly setup: CellSetup) {
    const { host, root, memory } = setup;
    this.loads = new SecurityLoads(host.load);
    this.picker = createSecurityPicker(host.securities, this.show);
    this.status = child(root, 'cw-status');
    this.status.setAttribute('role', 'status');
    const remembered = host.securities.find((each) => each.id === memory.read().security);
    const first = remembered ?? host.securities.find((each) => each.id === host.startWith);
    if (first) void this.show(first);
  }

  destroy = (): void => this.view?.destroy();

  /** Shows the security: its old chart dimmed while the host answers, then its chart or the failure. */
  private show = async (security: Security): Promise<void> => {
    this.picker.showChosen(security);
    this.showLoading(security);
    const outcome = checked(await this.loads.request(security.id));
    if (outcome.status === 'stale') return;
    this.setup.root.classList.remove(LOADING);
    this.status.textContent = '';
    if (outcome.status === 'loaded') this.showChart(security, outcome.input);
    else this.showFailure(security, outcome.message);
  };

  private showLoading(security: Security): void {
    this.setup.root.classList.add(LOADING);
    this.status.textContent = `Loading ${security.name}…`;
    // With no chart yet there is no top bar either: a bare one carries the picker meanwhile,
    // over room the size of the price pane, so the page doesn't jump when the chart lands.
    if (this.view) return;
    const root = this.barOnly();
    child(root, 'cw-placeholder');
    this.replaceView(root, () => {});
  }

  private showChart(security: Security, input: ChartInput): void {
    const opensOn = chosenTimeframe(input.timeframes, this.setup.memory.read().timeframe);
    if (!opensOn) {
      this.showMessage(`No bars for ${security.name}.`);
      return;
    }
    const root = element('div', 'cw-view');
    this.replaceView(root, () => chart.destroy());
    const chart = new ChartController({ ...this.chartSetup(security, input), root, opensOn });
    this.setup.memory.write({ security: security.id });
  }

  /** What a security's chart is built with: its input as a fixed host, and its own drawings. */
  private chartSetup(security: Security, input: ChartInput) {
    const { host, storage, memory } = this.setup;
    // A catalogue's indicators differ by security, so the reader's set is kept whole (rule 2).
    const set = memory.read().indicators ?? startingSet(input.indicators, null);
    const drawingsKey = host.storageKey && `${host.storageKey}:${security.id}`;
    const fixed = { chart: input, anchorBy: host.anchorBy, timeLabels: host.timeLabels };
    return { host: fixed, storage, memory, set, lead: this.picker.element, drawingsKey };
  }

  private showFailure(security: Security, message: string): void {
    const retry = button(
      { className: 'cw-button', label: 'Try again', text: 'Try again' },
      () => void this.show(security),
    );
    this.showMessage(`Couldn't load ${security.name}: ${message}.`).append(retry);
  }

  /** A message in place of the chart, under a bar that still carries the picker. */
  private showMessage(text: string): HTMLElement {
    const root = this.barOnly();
    const message = child(root, 'cw-message');
    message.setAttribute('role', 'status');
    message.append(text, ' ');
    this.replaceView(root, () => {});
    return message;
  }

  private barOnly(): HTMLElement {
    const root = element('div', 'cw-view');
    child(root, 'cw-top-bar-slot').append(this.picker.element);
    return root;
  }

  private replaceView(next: HTMLElement, destroy: () => void): void {
    this.view?.destroy();
    this.view?.element.remove();
    this.setup.root.append(next);
    this.view = { element: next, destroy };
  }
}
