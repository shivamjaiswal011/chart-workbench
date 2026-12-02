import {
  attachLegends,
  chartContent,
  engineTheme,
  shownAtStart,
  type ChartState,
} from './chart/chart-view';
import { createLightweightEngine } from './engine/lightweight-engine';
import type { FixedHost } from './host-contract';
import type { ChartEngine } from './engine/chart-engine';
import { colourResolver, type ColourOf } from './theme';
import { attachDrawingLayer } from './drawing/drawing-layer';
import { pageDrawingStore } from './drawing/drawing-store';
import type { SceneAxis } from './drawing/scene';
import styles from './styles.css';
import tokens from './tokens.css';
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

function child(parent: HTMLElement, className: string): HTMLElement {
  const element = document.createElement('div');
  element.className = className;
  return parent.appendChild(element);
}

function showMessage(root: HTMLElement, message: string): void {
  const box = child(root, 'cw-message');
  box.setAttribute('role', 'status');
  box.textContent = message;
}

/** The page regions of one workbench: the top bar, the tool rail, and the stage the chart sits on. */
interface Regions {
  root: HTMLElement;
  topBarSlot: HTMLElement;
  railSlot: HTMLElement;
  stage: HTMLElement;
}

function regions(root: HTMLElement): Regions {
  const topBarSlot = child(root, 'cw-top-bar-slot');
  const body = child(root, 'cw-body');
  return {
    root,
    topBarSlot,
    railSlot: child(body, 'cw-rail-slot'),
    stage: child(body, 'cw-stage'),
  };
}

/** The shown timeframe as drawings are anchored on it. */
function sceneAxis(state: ChartState, host: FixedHost): SceneAxis {
  const { bars, id: timeframe } = state.timeframe;
  return { times: bars.map((bar) => bar.time), anchorBy: host.anchorBy ?? 'time', timeframe };
}

/** What a chart is drawn with: its state and the resolver for its colours. */
interface Drawing {
  state: ChartState;
  colourOf: ColourOf;
}

function shownEngine(
  root: HTMLElement,
  chart: HTMLElement,
  { state, colourOf }: Drawing,
): ChartEngine {
  const theme = engineTheme(root, colourOf);
  const engine = createLightweightEngine({ container: chart, theme, timeLabels: state.timeLabels });
  engine.show(chartContent(state, root, colourOf));
  return engine;
}

/** A chart that has been drawn on its stage, ready for what is laid over it. */
interface DrawnChart {
  page: Regions;
  chart: HTMLElement;
  engine: ChartEngine;
  colourOf: ColourOf;
}

/** Lays the drawing tools over the chart; returns what takes them off. */
function attachDrawings(drawn: DrawnChart, state: ChartState, host: FixedHost): () => void {
  const { page, chart, engine, colourOf } = drawn;
  const drawingOn = {
    chart,
    pane: engine.pricePane,
    axis: sceneAxis(state, host),
    bars: state.timeframe.bars,
  };
  const store = pageDrawingStore(host.storageKey);
  return attachDrawingLayer({ ...page, ...drawingOn, store, colourOf });
}

function drawChart(root: HTMLElement, state: ChartState, host: FixedHost): () => void {
  if (state.timeframe.bars.length === 0) {
    showMessage(root, `No bars for ${state.timeframe.label}.`);
    return () => {};
  }
  const colourOf = colourResolver(root);
  const page = regions(root);
  const chart = child(page.stage, 'cw-chart');
  const engine = shownEngine(root, chart, { state, colourOf });
  attachLegends({ layer: child(page.stage, 'cw-legends'), engine, state, colourOf });
  const detachDrawings = attachDrawings({ page, chart, engine, colourOf }, state, host);
  return () => {
    detachDrawings();
    engine.destroy();
  };
}

/** The workbench's own element. Its bars are a canvas, so the legends are its words for a screen reader. */
function workbenchRoot(container: HTMLElement): HTMLElement {
  const root = child(container, 'chart-workbench');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Chart');
  // Focusable, so the chart's keys (Escape, Delete, undo) act only when it has focus.
  root.tabIndex = 0;
  return root;
}

/** The host's chart input, checked; a bad one is said in the container and thrown. */
function checkedInput(root: HTMLElement, host: FixedHost): FixedHost['chart'] {
  try {
    assertChartInput(host.chart);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    showMessage(root, `The chart couldn't be drawn: ${reason}.`);
    throw error;
  }
  return host.chart;
}

/**
 * Draws a workbench in the container for a fixed host (docs/algorithms/host-contract.md).
 * A bad input throws a ChartInputError naming the field, and the container says so too.
 */
export function create(container: HTMLElement, host: FixedHost): Workbench {
  ensureStyles();
  const root = workbenchRoot(container);
  const input = checkedInput(root, host);
  const [timeframe] = input.timeframes;
  if (!timeframe) throw new Error('chart-workbench: a checked input has a timeframe');
  const shown = shownAtStart(input.indicators, timeframe);
  const state: ChartState = { timeframe, shown, timeLabels: host.timeLabels ?? 'dates' };
  const destroyChart = drawChart(root, state, host);
  return {
    destroy: () => {
      destroyChart();
      root.remove();
    },
  };
}
