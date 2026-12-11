import { startingSet, withNewcomers } from './chart/indicator-set';
import { chosenTimeframe } from './chart/timeframe-choice';
import type { ViewMemory } from './chart/view-memory';
import { ChartController, type LinkListeners } from './chart-controller';
import type { ControlHosts } from './chart-stage';
import { ChartInputError } from './chart-input-error';
import type { DrawingHub } from './drawing/drawing-store';
import type { Time } from './drawing/model';
import type { LinkedView } from './engine/view-edges';
import type { CatalogueHost, ChartInput, Security } from './host-contract';
import { SecurityLoads, type KeptInputs, type LoadOutcome } from './securities/security-loads';
import { button, element } from './ui/controls';
import { createSecurityPicker, type SecurityPicker } from './ui/security-picker';
import { assertChartInput } from './validate-chart-input';

/** What a cell is built from. */
export interface CellSetup {
  /** The cell's own box in the grid: its chart, its messages. */
  box: HTMLElement;
  /** Where its top bar and tool rail go: the grid's shared bar and rail. */
  hosts: ControlHosts;
  host: CatalogueHost;
  /** The cell's remembered view; its `security` is what the cell opens on. */
  memory: ViewMemory;
  hub: DrawingHub;
  kept: KeptInputs;
  /** Told the time under the reader's cursor on this cell. */
  onHover: (time: Time | null) => void;
  /** Told the chart's own height, or undefined while the cell shows no chart. */
  onOwnHeight: (height: number | undefined) => void;
  /** Told what linked charts follow: a picked timeframe, a fresh fit, a moved view. */
  links: LinkListeners;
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

/** What is on show in a cell, and what takes it down. */
interface CellView {
  elements: HTMLElement[];
  destroy: () => void;
}

/**
 * One chart of a catalogue host: it shows a security, and its picker changes which
 * (securities-grid-and-layouts.md, rules 1 to 6).
 */
export class SecurityCell {
  private readonly picker: SecurityPicker;
  private readonly loads: SecurityLoads;
  private readonly status: HTMLElement;
  private chart: ChartController | undefined;
  private view: CellView | undefined;
  /** A host's answer can arrive after the workbench is destroyed; it then draws nothing. */
  private isDestroyed = false;

  constructor(private readonly setup: CellSetup) {
    const { host, box, memory } = setup;
    this.loads = new SecurityLoads(host.load, setup.kept);
    this.picker = createSecurityPicker(host.securities, this.show);
    this.status = child(box, 'cw-status');
    this.status.setAttribute('role', 'status');
    const wanted = memory.read().security;
    const security = host.securities.find((each) => each.id === wanted);
    if (security) void this.show(security);
    else this.showMessage(`${wanted ?? 'This security'} is no longer listed. Pick another.`);
  }

  destroy = (): void => {
    this.isDestroyed = true;
    this.clearView();
  };

  /** Makes the chart this much taller, so the cell fills its row (rule 10a). */
  fill = (extraHeight: number): void => this.chart?.fill(extraHeight);

  /** Puts the crosshair on the bar holding the time: another cell's cursor (rule 11). */
  pointAt = (time: Time | null): void => this.chart?.pointAt(time);

  /** Switches to the timeframe, or, while loading, opens on it (rule 19). */
  showTimeframe = (id: string): void => {
    if (this.chart) this.chart.showTimeframe(id);
    else this.setup.memory.write({ timeframe: id });
  };

  /** The chart's view, or null while it shows no chart. */
  linkedView = (): LinkedView | null => this.chart?.linkedView() ?? null;

  /** Shows another chart's view (rule 20). */
  follow = (view: LinkedView): void => this.chart?.follow(view);

  /** Shows the security: its old chart dimmed while the host answers, then its chart or the failure. */
  private show = async (security: Security): Promise<void> => {
    this.picker.showChosen(security);
    this.showLoading(security);
    const outcome = checked(await this.loads.request(security.id));
    if (outcome.status === 'stale' || this.isDestroyed) return;
    this.setup.box.classList.remove(LOADING);
    this.status.textContent = '';
    if (outcome.status === 'loaded') this.showChart(security, outcome.input);
    else this.showFailure(security, outcome.message);
  };

  private showLoading(security: Security): void {
    this.setup.box.classList.add(LOADING);
    this.status.textContent = `Loading ${security.name}…`;
    // With no chart yet there is no top bar either: a bare one carries the picker meanwhile,
    // over room the size of the price pane, so the page doesn't jump when the chart lands.
    if (this.view) return;
    this.replaceView([this.barOnly(), child(this.setup.box, 'cw-placeholder')], () => {});
  }

  private showChart(security: Security, input: ChartInput): void {
    const opensOn = chosenTimeframe(input, this.setup.memory.read().timeframe);
    if (!opensOn) {
      this.showMessage(`No bars for ${security.name}.`);
      return;
    }
    const root = element('div', 'cw-view');
    this.clearView();
    this.setup.box.append(root);
    const chart = new ChartController({ ...this.chartSetup(security, input), root, opensOn });
    this.chart = chart;
    this.view = { elements: [root], destroy: chart.destroy };
    this.setup.memory.write({ security: security.id });
    this.setup.links.onFitted();
  }

  /** What a security's chart is built with: its input as a fixed host, and its own drawings. */
  private chartSetup(security: Security, input: ChartInput) {
    const { host, memory, hub, hosts, onHover, onOwnHeight, links } = this.setup;
    // A catalogue's indicators differ by security, so the reader's set is kept whole (rule 2).
    const remembered = memory.read();
    const set = remembered.indicators
      ? withNewcomers(remembered.indicators, input.indicators, remembered.offered)
      : startingSet(input.indicators, null);
    const store = hub.storeFor(host.storageKey && `${host.storageKey}:${security.id}`);
    const fixed = { chart: input, anchorBy: host.anchorBy, timeLabels: host.timeLabels };
    const told = { onHover, onOwnHeight, links };
    return { host: fixed, memory, store, set, lead: this.picker.element, hosts, ...told };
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
    const message = element('div', 'cw-message');
    message.setAttribute('role', 'status');
    message.append(text, ' ');
    this.replaceView([this.barOnly(), this.setup.box.appendChild(message)], () => {});
    return message;
  }

  /** A top bar holding only the picker, in the grid's shared bar. */
  private barOnly(): HTMLElement {
    const bar = child(this.setup.hosts.topBar, 'cw-top-bar-slot');
    bar.append(this.picker.element);
    return bar;
  }

  private clearView(): void {
    this.view?.destroy();
    for (const each of this.view?.elements ?? []) each.remove();
    this.view = undefined;
    this.chart = undefined;
    this.setup.onOwnHeight(undefined);
  }

  /** Takes down what was on show, then counts the elements as the new view. */
  private replaceView(elements: HTMLElement[], destroy: () => void): void {
    const previous = this.view;
    previous?.destroy();
    for (const each of previous?.elements ?? []) if (!elements.includes(each)) each.remove();
    this.chart = undefined;
    this.view = { elements, destroy };
  }
}
