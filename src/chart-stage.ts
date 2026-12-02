import { attachLegends, chartContent, engineTheme, type ChartState } from './chart/chart-view';
import { entriesFor, type IndicatorSet } from './chart/indicator-set';
import type { LegendActions } from './chart/legend-view';
import { attachDrawingLayer, type DrawingLayer } from './drawing/drawing-layer';
import { pageDrawingStore } from './drawing/drawing-store';
import type { ChartEngine } from './engine/chart-engine';
import { createLightweightEngine } from './engine/lightweight-engine';
import type { ChartInput, FixedHost, Timeframe } from './host-contract';
import type { KeyValueStorage } from './page-storage';
import { colourResolver, type ColourOf } from './theme';
import { element } from './ui/controls';

/** What a stage is built from: where it goes, what the host gave, and what leads its top bar. */
export interface StageSetup {
  root: HTMLElement;
  host: FixedHost;
  input: ChartInput;
  storage: KeyValueStorage | null;
  /** Controls placed first in the top bar (the timeframe buttons, the Indicators button). */
  leading: HTMLElement;
  /** Where a legend row's hide and remove buttons lead. */
  legendActions: LegendActions;
  /** The key the drawings are kept under; none keeps them for the page only. */
  drawingsKey: string | undefined;
}

/** One chart with its legends and drawing tools; it can be shown on any timeframe with any indicators. */
export interface Stage {
  show: (view: StageView, keep: 'fit' | 'keep') => void;
  destroy: () => void;
}

/** The parts of a stage that last across timeframes. */
interface StageParts {
  setup: StageSetup;
  colourOf: ColourOf;
  engine: ChartEngine;
  legendLayer: HTMLElement;
  drawings: DrawingLayer;
}

function child(parent: HTMLElement, className: string): HTMLElement {
  return parent.appendChild(element('div', className));
}

/** The page regions of one stage: the top bar, the tool rail, and the chart with what is laid over it. */
function pageRegions({ root, leading }: StageSetup) {
  const topBarSlot = child(root, 'cw-top-bar-slot');
  topBarSlot.append(leading);
  const body = child(root, 'cw-body');
  const railSlot = child(body, 'cw-rail-slot');
  const stage = child(body, 'cw-stage');
  const chart = child(stage, 'cw-chart');
  return { root, topBarSlot, railSlot, stage, chart, legendLayer: child(stage, 'cw-legends') };
}

function stageParts(setup: StageSetup): StageParts {
  const { root, host, storage } = setup;
  const colourOf = colourResolver(root);
  const { legendLayer, ...page } = pageRegions(setup);
  const timeLabels = host.timeLabels ?? 'dates';
  const theme = engineTheme(root, colourOf);
  const engine = createLightweightEngine({ container: page.chart, theme, timeLabels });
  const store = pageDrawingStore(storage, setup.drawingsKey);
  const drawings = attachDrawingLayer({ ...page, pane: engine.pricePane, store, colourOf });
  return { setup, colourOf, engine, legendLayer, drawings };
}

/** What a stage is asked to show: a timeframe and the reader's indicators. */
export interface StageView {
  timeframe: Timeframe;
  set: IndicatorSet;
}

/** Shows the view: its bars and indicators, legends that read them, and the drawings placed on it. */
function showView(parts: StageParts, view: StageView, keep: 'fit' | 'keep'): void {
  const { setup, colourOf, engine } = parts;
  const { root, host, input } = setup;
  const { timeframe } = view;
  const entries = entriesFor(view.set, { indicators: input.indicators, timeframe });
  const state: ChartState = { timeframe, entries, timeLabels: host.timeLabels ?? 'dates' };
  engine.show(chartContent(state, root, colourOf), keep);
  attachLegends({
    layer: parts.legendLayer,
    engine,
    state,
    colourOf,
    actions: setup.legendActions,
  });
  const times = timeframe.bars.map((bar) => bar.time);
  const axis = { times, anchorBy: host.anchorBy ?? 'time', timeframe: timeframe.id };
  parts.drawings.showTimeline(axis, timeframe.bars);
}

export function createStage(setup: StageSetup): Stage {
  const parts = stageParts(setup);
  const destroy = () => {
    parts.drawings.detach();
    parts.engine.destroy();
  };
  return { show: (view, keep) => showView(parts, view, keep), destroy };
}
