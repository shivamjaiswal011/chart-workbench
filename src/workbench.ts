import { chosenTimeframe, timeframeMemory } from './chart/timeframe-choice';
import { createStage } from './chart-stage';
import type { ChartInput, FixedHost, Timeframe } from './host-contract';
import { pageStorage } from './page-storage';
import styles from './styles.css';
import tokens from './tokens.css';
import { element } from './ui/controls';
import { createTimeframeBar } from './ui/timeframe-bar';
import { attachTooltips } from './ui/tooltip';
import { assertChartInput } from './validate-chart-input';

/** A workbench on a page; `destroy` removes it and frees the chart. */
export interface Workbench {
  destroy: () => void;
}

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

/** The chart on the remembered timeframe, with buttons that switch it and remember the choice. */
function drawChart(root: HTMLElement, host: FixedHost, opensOn: Timeframe): () => void {
  const storage = pageStorage();
  const memory = timeframeMemory(storage, host.storageKey);
  const pick = (timeframe: Timeframe) => {
    stage.show(timeframe);
    timeframes.showChosen(timeframe.id);
    memory.write(timeframe.id);
  };
  const timeframes = createTimeframeBar(host.chart.timeframes, pick);
  const stage = createStage({
    root,
    host,
    input: host.chart,
    storage,
    leading: timeframes.element,
  });
  stage.show(opensOn);
  timeframes.showChosen(opensOn.id);
  return stage.destroy;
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

/**
 * Draws a workbench in the container for a fixed host (docs/algorithms/host-contract.md).
 * A bad input throws a ChartInputError naming the field, and the container says so too.
 */
export function create(container: HTMLElement, host: FixedHost): Workbench {
  ensureStyles();
  const root = workbenchRoot(container);
  const input = checkedInput(root, host);
  const remembered = timeframeMemory(pageStorage(), host.storageKey).read();
  const opensOn = chosenTimeframe(input.timeframes, remembered);
  if (!opensOn) showMessage(root, noBarsMessage(input.timeframes));
  const destroyChart = opensOn ? withTooltips(root, drawChart(root, host, opensOn)) : () => {};
  return {
    destroy: () => {
      destroyChart();
      root.remove();
    },
  };
}
