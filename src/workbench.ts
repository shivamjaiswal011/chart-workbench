import { chosenTimeframe } from './chart/timeframe-choice';
import { viewMemory } from './chart/view-memory';
import { startingSet } from './chart/indicator-set';
import { ChartController } from './chart-controller';
import { pageDrawingStore } from './drawing/drawing-store';
import { Workspace } from './workspace/workspace';
import { assertHostKind, isFixedHost } from './validate-host';
import type { CatalogueHost, ChartInput, FixedHost, Host, Timeframe } from './host-contract';
import { pageStorage } from './page-storage';
import styles from './styles.css';
import tokens from './tokens.css';
import { element } from './ui/controls';
import { attachTooltips } from './ui/tooltip';
import { assertChartInput } from './validate-chart-input';

/** A workbench on a page; `destroy` removes it and frees the chart. */
export interface Workbench {
  destroy: () => void;
  /**
   * Puts an indicator on a fixed host's chart as if the reader had ticked it, or shows it if
   * hidden: for a control outside the chart. A catalogue host's workbench ignores it.
   */
  showIndicator: (indicatorId: string) => void;
}

/** A drawn chart as the workbench holds it. */
interface Drawn {
  destroy: () => void;
  showIndicator: (indicatorId: string) => void;
}

const NOTHING_DRAWN: Drawn = { destroy: () => {}, showIndicator: () => {} };

const STYLE_ID = 'chart-workbench-styles';

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = tokens + styles;
  document.head.append(style);
}

function showMessage(root: HTMLElement, message: string): void {
  const box = root.appendChild(element('div', 'cw-message'));
  box.setAttribute('role', 'status');
  box.textContent = message;
}

/** The workbench's own element. Its bars are a canvas, so the legends are its words for a screen reader. */
function workbenchRoot(container: HTMLElement): HTMLElement {
  const root = container.appendChild(element('div', 'chart-workbench'));
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Chart');
  // Focusable, so the chart's keys (Escape, Delete, undo) act only when it has focus.
  root.tabIndex = 0;
  return root;
}

/** The host's chart input, checked; a bad one is said in the container and thrown. */
function checkedInput(root: HTMLElement, host: FixedHost): ChartInput {
  try {
    assertChartInput(host.chart);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    showMessage(root, `The chart couldn't be drawn: ${reason}.`);
    throw error;
  }
  return host.chart;
}

/** "No bars for Weekly." for one timeframe; for several, that none of them has any. */
function noBarsMessage(timeframes: Timeframe[]): string {
  const [only] = timeframes;
  return timeframes.length === 1 && only
    ? `No bars for ${only.label}.`
    : 'No bars on any timeframe.';
}

/** Adds the controls' tooltips; the returned function takes them off, then runs `destroy`. */
function withTooltips(root: HTMLElement, destroy: () => void): () => void {
  const listening = new AbortController();
  attachTooltips(root, listening.signal);
  return () => {
    listening.abort();
    destroy();
  };
}

/** A fixed host's chart: checked, then drawn on the timeframe it opens on. */
function drawFixed(root: HTMLElement, host: FixedHost): Drawn {
  const input = checkedInput(root, host);
  const storage = pageStorage();
  const memory = viewMemory(storage, host.storageKey);
  const remembered = memory.read();
  const opensOn = chosenTimeframe(input.timeframes, remembered.timeframe);
  if (!opensOn) {
    showMessage(root, noBarsMessage(input.timeframes));
    return NOTHING_DRAWN;
  }
  const set = startingSet(input.indicators, remembered.indicators);
  const store = pageDrawingStore(storage, host.storageKey);
  return new ChartController({ root, host, memory, store, opensOn, set });
}

/** A catalogue host's workspace: a grid of charts, each loading the security it shows. */
function drawCatalogue(root: HTMLElement, host: CatalogueHost): Drawn {
  const { destroy } = new Workspace({ root, host, storage: pageStorage() });
  return { ...NOTHING_DRAWN, destroy };
}

/** The host, checked to be one kind; a bad one is said in the container and thrown. */
function checkedHost(root: HTMLElement, host: Host): Host {
  try {
    assertHostKind(host);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    showMessage(root, `The chart couldn't be drawn: ${reason}.`);
    throw error;
  }
  return host;
}

/**
 * Draws a workbench in the container (docs/algorithms/host-contract.md): one chart for a fixed
 * host, a chart with a security picker for a catalogue host. A bad input throws a
 * ChartInputError naming the field, and the container says so too.
 */
export function create(container: HTMLElement, host: Host): Workbench {
  ensureStyles();
  const root = workbenchRoot(container);
  const checked = checkedHost(root, host);
  const drawn = isFixedHost(checked) ? drawFixed(root, checked) : drawCatalogue(root, checked);
  const destroyChart = withTooltips(root, drawn.destroy);
  const destroy = () => {
    destroyChart();
    root.remove();
  };
  return { destroy, showIndicator: drawn.showIndicator };
}
