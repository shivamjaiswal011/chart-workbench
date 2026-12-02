import { toggled, withHiddenFlipped, type IndicatorSet } from './chart/indicator-set';
import type { ViewMemory } from './chart/view-memory';
import { createStage, type ControlHosts, type Stage } from './chart-stage';
import type { DrawingStore } from './drawing/drawing-store';
import type { Time } from './drawing/model';
import type { FixedHost, Timeframe } from './host-contract';
import { element } from './ui/controls';
import { createIndicatorsMenu, type IndicatorsMenu } from './ui/indicators-menu';
import { createTimeframeBar, type TimeframeBar } from './ui/timeframe-bar';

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
}

/**
 * One chart's view and the controls that change it: which timeframe is shown and which
 * indicators are on it. Every change redraws the stage, brings the controls in line, and is remembered.
 */
export class ChartController {
  private timeframe: Timeframe;
  private set: IndicatorSet;
  private readonly timeframes: TimeframeBar;
  private readonly menu: IndicatorsMenu;
  private readonly stage: Stage;

  constructor(private readonly setup: ControllerSetup) {
    const { host } = setup;
    this.timeframe = setup.opensOn;
    this.set = setup.set;
    this.timeframes = createTimeframeBar(host.chart.timeframes, this.pickTimeframe);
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

  /** Puts the crosshair on the bar holding the time: another chart's cursor. */
  pointAt = (time: Time | null): void => this.stage.pointAt(time);

  private createStage(): Stage {
    const { root, host, store, hosts, onHover } = this.setup;
    const leading = element('div', 'cw-leading');
    const lead = this.setup.lead ? [this.setup.lead] : [];
    leading.append(...lead, this.timeframes.element, this.menu.element);
    const legendActions = { toggleHidden: this.flipHidden, remove: this.toggleIndicator };
    const input = host.chart;
    return createStage({ root, host, input, store, leading, legendActions, hosts, onHover });
  }

  private pickTimeframe = (timeframe: Timeframe): void => {
    this.timeframe = timeframe;
    this.apply('fit');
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
    const { timeframe, set } = this;
    this.stage.show({ timeframe, set }, view);
    this.timeframes.showChosen(timeframe.id);
    this.menu.show({ set, timeframe });
    this.setup.memory.write({ timeframe: timeframe.id, indicators: set });
  }
}
