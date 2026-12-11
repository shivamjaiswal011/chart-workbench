import { chartContent, createLegends, engineTheme, type ChartState } from './chart/chart-view';
import { entriesFor, type IndicatorSet } from './chart/indicator-set';
import type { LegendActions } from './chart/legend-view';
import { attachDrawingLayer, type DrawingLayer } from './drawing/drawing-layer';
import type { DrawingStore } from './drawing/drawing-store';
import type { Time } from './drawing/model';
import type { ChartContent, ChartEngine } from './engine/chart-engine';
import { createLightweightEngine } from './engine/lightweight-engine';
import { totalHeight } from './engine/pane-layout';
import type { BarRange } from './engine/view-edges';
import type { BarShape, ChartInput, FixedHost, Timeframe } from './host-contract';
import { colourResolver, type ColourOf } from './theme';
import { element } from './ui/controls';

/** Where a stage's top bar and tool rail go when they aren't inside the stage's own root. */
export interface ControlHosts {
  topBar: HTMLElement;
  rail: HTMLElement;
}

/** What a stage is built from: where it goes, what the host gave, and what leads its top bar. */
export interface StageSetup {
  root: HTMLElement;
  host: FixedHost;
  input: ChartInput;
  /** Where the reader's drawings on this chart are kept. */
  store: DrawingStore;
  /** Controls placed first in the top bar (the timeframe buttons, the Indicators button). */
  leading: HTMLElement;
  /** Where a legend row's hide and remove buttons lead. */
  legendActions: LegendActions;
  /** A grid shares one top bar and one rail between its charts; alone, a stage holds its own. */
  hosts?: ControlHosts;
  /** Told the time under the reader's cursor, and null when it leaves. */
  onHover?: (time: Time | null) => void;
  /** Told the chart's own height, before any extra, each time what it shows changes. */
  onOwnHeight?: (height: number) => void;
  /** Told each time the view moves: a zoom, a scroll, or a redraw. */
  onViewMove?: () => void;
}

/** What a stage is asked to show: a timeframe and the reader's indicators. */
export interface StageView {
  timeframe: Timeframe;
  set: IndicatorSet;
  shape: BarShape;
}

/** One chart with its legends and drawing tools; it can be shown on any timeframe with any indicators. */
export interface Stage {
  show: (view: StageView, keep: 'fit' | 'keep') => void;
  /** Puts the crosshair and the legends on the bar holding the time (another chart's cursor). */
  pointAt: (time: Time | null) => void;
  /** Makes the price pane this much taller than its own height, so the chart fills its row. */
  fill: (extraHeight: number) => void;
  /** The bars on screen, as positions from the first bar, or null before bars are shown. */
  visibleBars: () => BarRange | null;
  /** Shows these bar positions (another chart's view placed on this chart's bars). */
  showBars: (range: BarRange) => void;
  destroy: () => void;
}

/** The parts of a stage that last across timeframes. */
interface StageParts {
  setup: StageSetup;
  colourOf: ColourOf;
  engine: ChartEngine;
  legendLayer: HTMLElement;
  drawings: DrawingLayer;
  /** The stage's own elements, some of which may sit in another's hosts. */
  owned: HTMLElement[];
  /** What is on show, to draw it again at another height. */
  shown?: ChartState;
  /** Height added to the price pane so the chart fills its row. */
  extraHeight: number;
}

function child(parent: HTMLElement, className: string): HTMLElement {
  return parent.appendChild(element('div', className));
}

/** The page regions of one stage: the top bar, the tool rail, and the chart with what is laid over it. */
function pageRegions({ root, leading, hosts }: StageSetup) {
  const topBarSlot = child(hosts?.topBar ?? root, 'cw-top-bar-slot');
  topBarSlot.append(leading);
  const body = child(root, 'cw-body');
  const railSlot = child(hosts?.rail ?? body, 'cw-rail-slot');
  const stage = child(body, 'cw-stage');
  const chart = child(stage, 'cw-chart');
  return { root, topBarSlot, railSlot, stage, chart, legendLayer: child(stage, 'cw-legends') };
}

function stageParts(setup: StageSetup): StageParts {
  const { root, host, store } = setup;
  const colourOf = colourResolver(root);
  const { legendLayer, ...page } = pageRegions(setup);
  const timeLabels = host.timeLabels ?? 'dates';
  const theme = engineTheme(root, colourOf);
  const engine = createLightweightEngine({ container: page.chart, theme, timeLabels });
  const drawings = attachDrawingLayer({ ...page, pane: engine.pricePane, store, colourOf });
  engine.onViewMove(() => setup.onViewMove?.());
  const owned = [page.topBarSlot, page.railSlot];
  return { setup, colourOf, engine, legendLayer, drawings, owned, extraHeight: 0 };
}

/** Legends that read the state, redrawn on every hover, with the hovered time passed on. */
function followHover(parts: StageParts, state: ChartState): void {
  const { setup, colourOf, engine } = parts;
  const legends = {
    layer: parts.legendLayer,
    engine,
    state,
    colourOf,
    actions: setup.legendActions,
  };
  const renderLegends = createLegends(legends);
  engine.onHover((hover) => {
    renderLegends(hover);
    setup.onHover?.(hover?.time ?? null);
  });
}

/** The content with the extra height the chart has been asked to take, on its price pane. */
function filledContent(parts: StageParts, content: ChartContent): ChartContent {
  return { ...content, priceHeight: content.priceHeight + parts.extraHeight };
}

/** Draws the state at the chart's own height plus the extra it has been asked to take. */
function draw(parts: StageParts, state: ChartState, keep: 'fit' | 'keep'): void {
  const content = chartContent(state, parts.setup.root, parts.colourOf);
  parts.setup.onOwnHeight?.(totalHeight(content));
  parts.engine.show(filledContent(parts, content), keep);
  followHover(parts, state);
  parts.shown = state;
}

/** Shows the view: its bars and indicators, legends that read them, and the drawings placed on it. */
function showView(parts: StageParts, view: StageView, keep: 'fit' | 'keep'): void {
  const { host, input } = parts.setup;
  const { timeframe } = view;
  const entries = entriesFor(view.set, { indicators: input.indicators, timeframe });
  draw(
    parts,
    { timeframe, entries, timeLabels: host.timeLabels ?? 'dates', shape: view.shape },
    keep,
  );
  const times = timeframe.bars.map((bar) => bar.time);
  const axis = { times, anchorBy: host.anchorBy ?? 'time', timeframe: timeframe.id };
  parts.drawings.showTimeline(axis, timeframe.bars);
}

/**
 * Another height: the chart is resized, not redrawn, so the view the reader has (or the first
 * fit, which the engine hasn't laid out yet) stays, and the legends move to the new pane tops.
 */
function fill(parts: StageParts, extraHeight: number): void {
  if (extraHeight === parts.extraHeight) return;
  parts.extraHeight = extraHeight;
  if (!parts.shown) return;
  const content = chartContent(parts.shown, parts.setup.root, parts.colourOf);
  parts.engine.resize(filledContent(parts, content));
  followHover(parts, parts.shown);
}

export function createStage(setup: StageSetup): Stage {
  const parts = stageParts(setup);
  const destroy = () => {
    parts.drawings.detach();
    parts.engine.destroy();
    for (const each of parts.owned) each.remove();
  };
  const show = (view: StageView, keep: 'fit' | 'keep') => showView(parts, view, keep);
  const { pointAt, visibleBars, showBars } = parts.engine;
  return { show, pointAt, fill: (extra) => fill(parts, extra), visibleBars, showBars, destroy };
}
