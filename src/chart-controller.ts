import { offeredSoFar, toggled, withHiddenFlipped, type IndicatorSet } from './chart/indicator-set';
import type { ViewMemory } from './chart/view-memory';
import { createStage, type ControlHosts, type Stage } from './chart-stage';
import type { DrawingStore } from './drawing/drawing-store';
import type { Time } from './drawing/model';
import { edgesOfRange, rangeOnBars, type LinkedView } from './engine/view-edges';
import { carriesWidths } from './chart/bar-shape';
import type { BarShape, FixedHost, Timeframe } from './host-contract';
import { element } from './ui/controls';
import { createIndicatorsMenu, type IndicatorsMenu } from './ui/indicators-menu';
import { createShapeSwitch, type ShapeSwitch } from './ui/shape-switch';
import { createTimeframeBar, type TimeframeBar } from './ui/timeframe-bar';

/** What a chart in a grid tells the grid, so linked charts can follow it (ADR-0003). */
export interface LinkListeners {
  /** The reader picked a timeframe on this chart. */
  onTimeframePicked: (timeframeId: string) => void;
  /** The chart was drawn on new bars and fitted to them. */
  onFitted: () => void;
  /** The view moved: a zoom, a scroll, or a redraw. */
  onViewMove: () => void;
}

/** What a controller is built from. */
export interface ControllerSetup {
  root: HTMLElement;
  host: FixedHost;
  memory: ViewMemory;
  /** Where the reader's drawings on this chart are kept. */
  store: DrawingStore;
  /** The timeframe the chart opens on. */
  opensOn: Timeframe;
  /** The indicators the chart opens with. */
  set: IndicatorSet;
  /** A control placed before the timeframes (a catalogue host's security button). */
  lead?: HTMLElement;
  /** A grid's shared top bar and rail; alone, the chart holds its own. */
  hosts?: ControlHosts;
  /** Told the time under the reader's cursor, and null when it leaves. */
  onHover?: (time: Time | null) => void;
  /** Told the chart's own height each time what it shows changes. */
  onOwnHeight?: (height: number) => void;
  /** A grid's listeners, for linked charts. */
  links?: LinkListeners;
}

/**
 * One chart's view and the controls that change it: which timeframe is shown and which
 * indicators are on it. Every change redraws the stage, brings the controls in line, and is remembered.
 */
export class ChartController {
  private timeframe: Timeframe;
  private set: IndicatorSet;
  private shape: BarShape;
  private readonly timeframes: TimeframeBar;
  private readonly shapes: ShapeSwitch;
  private readonly menu: IndicatorsMenu;
  private readonly stage: Stage;

  constructor(private readonly setup: ControllerSetup) {
    const { host } = setup;
    this.timeframe = setup.opensOn;
    this.set = setup.set;
    this.shape = setup.memory.read().shape ?? 'candles';
    this.timeframes = createTimeframeBar(host.chart.timeframes, this.pickTimeframe);
    this.shapes = createShapeSwitch(this.pickShape);
    this.menu = createIndicatorsMenu(host.chart.indicators, this.toggleIndicator);
    this.stage = this.createStage();
    this.apply('fit');
  }

  destroy = (): void => this.stage.destroy();

  /** Puts the indicator on the chart as if ticked, or shows it if hidden; unknown ids are ignored. */
  showIndicator = (id: string): void => {
    const isKnown = this.setup.host.chart.indicators.some((indicator) => indicator.id === id);
    const choice = this.set.find((each) => each.id === id);
    if (!isKnown || (choice && !choice.hidden)) return;
    this.set = choice ? withHiddenFlipped(this.set, id) : toggled(this.set, id);
    this.apply('keep');
  };

  /** Makes the chart this much taller than its own height, so it fills its row of a grid. */
  fill = (extraHeight: number): void => this.stage.fill(extraHeight);

  /** Puts the crosshair on the bar holding the time: another chart's cursor. */
  pointAt = (time: Time | null): void => this.stage.pointAt(time);

  /** Switches to the timeframe with this id, as a linked chart does; one it lacks or has no bars for is ignored. */
  showTimeframe = (id: string): void => {
    const wanted = this.setup.host.chart.timeframes.find((each) => each.id === id);
    if (!wanted || wanted === this.timeframe || wanted.bars.length === 0) return;
    this.timeframe = wanted;
    this.apply('fit');
    this.setup.links?.onFitted();
  };

  /** The view on screen with the timeframe it is counted on, or null before bars are shown. */
  linkedView = (): LinkedView | null => {
    const range = this.stage.visibleBars();
    const times = this.times();
    const edges = range && edgesOfRange(times, range);
    return edges ? { timeframe: this.timeframe.id, edges, times } : null;
  };

  /** Shows another linked chart's view on this chart's bars (rule 21). */
  follow = (view: LinkedView): void => {
    const range = rangeOnBars(this.times(), this.timeframe.id, view);
    if (range) this.stage.showBars(range);
  };

  private times() {
    return this.timeframe.bars.map((bar) => bar.time);
  }

  private createStage(): Stage {
    const { root, host, store, hosts, onHover, onOwnHeight } = this.setup;
    const leading = element('div', 'cw-leading');
    const lead = this.setup.lead ? [this.setup.lead] : [];
    leading.append(...lead, this.timeframes.element, this.shapes.element, this.menu.element);
    const legendActions = { toggleHidden: this.flipHidden, remove: this.toggleIndicator };
    const input = host.chart;
    const told = { onHover, onOwnHeight, onViewMove: this.setup.links?.onViewMove };
    return createStage({ root, host, input, store, leading, legendActions, hosts, ...told });
  }

  private pickTimeframe = (timeframe: Timeframe): void => {
    this.timeframe = timeframe;
    this.apply('fit');
    this.setup.links?.onTimeframePicked(timeframe.id);
    this.setup.links?.onFitted();
  };

  /** Redraws the bars in the shape, keeping the view (ADR-0006). */
  private pickShape = (shape: BarShape): void => {
    this.shape = shape;
    this.apply('keep');
  };

  /** Adds the indicator, or removes it if it is on the chart: the menu's tick and a row's remove. */
  private toggleIndicator = (id: string): void => {
    this.set = toggled(this.set, id);
    this.apply('keep');
  };

  private flipHidden = (id: string): void => {
    this.set = withHiddenFlipped(this.set, id);
    this.apply('keep');
  };

  /** `fit` for new bars; `keep` leaves the bars on screen where they were (indicators.md, rule 9). */
  private apply(view: 'fit' | 'keep'): void {
    const { timeframe, set, shape } = this;
    this.stage.show({ timeframe, set, shape }, view);
    this.timeframes.showChosen(timeframe.id);
    this.shapes.show(shape, carriesWidths(timeframe));
    this.menu.show({ set, timeframe });
    const offered = offeredSoFar(
      this.setup.memory.read().offered,
      this.setup.host.chart.indicators,
    );
    this.setup.memory.write({ timeframe: timeframe.id, indicators: set, offered, shape });
  }
}
