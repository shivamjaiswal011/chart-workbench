import type { MouseEventParams } from 'lightweight-charts';
import { lastIndexAtOrBefore } from '../drawing/anchor-position';
import type { Time } from '../drawing/model';
import type { Bar } from '../host-contract';
import { PRICE_PANE, type ChartContent, type ChartEngine, type Hover } from './chart-engine';
import {
  draw,
  engineTime,
  fitOpening,
  resize,
  type Drawn,
  type EngineSetup,
} from './lightweight-draw';
import { paneTops } from './pane-layout';
import { createOverlay, createPricePane, type Overlay } from './price-pane';
import { scalePriceOnWheel } from './price-wheel';
import { isFirstShown, type BarRange } from './view-edges';

export type { EngineSetup } from './lightweight-draw';
function hoverOf(drawn: Drawn, param: MouseEventParams): Hover | null {
  if (param.time === undefined || !param.point) return null;
  const onPrice = param.paneIndex === PRICE_PANE;
  const cursorPrice = onPrice ? drawn.candles.coordinateToPrice(param.point.y) : null;
  return { time: param.time as Time, cursorPrice };
}

/** Keeps the chart as wide as its container; its height is the panes' sum. */
function followWidth(setup: EngineSetup, current: () => Showing | undefined): ResizeObserver {
  let width = setup.container.clientWidth;
  const observer = new ResizeObserver(() => {
    const shownWidth = width;
    width = setup.container.clientWidth;
    const showing = current();
    showing?.drawn.chart.applyOptions({ width });
    // A chart drawn while hidden was fitted to no width: its bars are crushed to one edge.
    if (showing && isFirstShown(shownWidth, width))
      fitOpening(showing.drawn.chart, showing.content);
  });
  observer.observe(setup.container);
  return observer;
}

/** The chart being shown, with the content it was drawn from. */
interface Showing {
  drawn: Drawn;
  content: ChartContent;
}

/** The last bar at or before the time: on a longer timeframe, the week or month holding it. */
function barHolding(bars: Bar[], time: Time): Bar | undefined {
  const times = bars.map((bar) => bar.time);
  const index = lastIndexAtOrBefore(times, time);
  return index === undefined ? undefined : bars[index];
}

/** Draws the content with the overlay on its bars, and reports every crosshair move and view move. */
function showWithHover(setup: EngineSetup, content: ChartContent, hooks: ShowHooks): Showing {
  const drawn = draw(setup, content);
  drawn.candles.attachPrimitive(hooks.overlay.primitive);
  drawn.chart.subscribeCrosshairMove((param) => hooks.notify(hoverOf(drawn, param)));
  drawn.chart.timeScale().subscribeVisibleLogicalRangeChange(hooks.moved);
  return { drawn, content };
}

/** What a shown chart is wired to: the drawings' overlay, the hover listener and the view listener. */
interface ShowHooks {
  overlay: Overlay;
  notify: (hover: Hover | null) => void;
  moved: () => void;
}

/** The engine on TradingView's Lightweight Charts v5: one chart, a pane per reading. */
class LightweightEngine implements ChartEngine {
  private showing: Showing | undefined;
  private listener: (hover: Hover | null) => void = () => {};
  private viewListener: () => void = () => {};
  private readonly overlay = createOverlay();
  private readonly widthObserver: ResizeObserver;
  private readonly stopPriceWheel: () => void;
  readonly pricePane = createPricePane(() => this.showing?.drawn, this.overlay);

  constructor(private readonly setup: EngineSetup) {
    this.widthObserver = followWidth(setup, () => this.showing);
    this.stopPriceWheel = scalePriceOnWheel(
      setup.container,
      () => this.showing?.drawn,
      this.pricePane,
    );
  }

  // Arrow properties: a host of this object passes these on as bare functions.
  show = (content: ChartContent, view: 'fit' | 'keep'): void => {
    const timeScale = this.showing?.drawn.chart.timeScale();
    const range = view === 'keep' ? (timeScale?.getVisibleLogicalRange() ?? null) : null;
    this.clear();
    const hooks = {
      overlay: this.overlay,
      notify: (hover: Hover | null) => this.listener(hover),
      moved: () => this.viewListener(),
    };
    this.showing = showWithHover(this.setup, content, hooks);
    if (range) this.showing.drawn.chart.timeScale().setVisibleLogicalRange(range);
  };

  resize = (content: ChartContent): void => {
    if (!this.showing) return;
    resize(this.setup, this.showing.drawn.chart, content);
    this.showing = { ...this.showing, content };
  };

  onHover = (listener: (hover: Hover | null) => void): void => {
    this.listener = listener;
  };

  visibleBars = (): BarRange | null => {
    const range = this.showing?.drawn.chart.timeScale().getVisibleLogicalRange();
    return range ? { from: range.from, to: range.to } : null;
  };

  showBars = (range: BarRange): void => {
    this.showing?.drawn.chart.timeScale().setVisibleLogicalRange(range);
  };

  onViewMove = (listener: () => void): void => {
    this.viewListener = listener;
  };

  pointAt = (time: Time | null): void => {
    const drawn = this.showing?.drawn;
    if (!drawn) return;
    const bar = time === null ? undefined : barHolding(drawn.bars, time);
    if (bar) drawn.chart.setCrosshairPosition(bar.close, engineTime(bar.time), drawn.candles);
    else drawn.chart.clearCrosshairPosition();
    this.listener(bar ? { time: bar.time, cursorPrice: null } : null);
  };

  paneTops = (): number[] => (this.showing ? paneTops(this.showing.content) : []);

  destroy = (): void => {
    this.widthObserver.disconnect();
    this.stopPriceWheel();
    this.clear();
  };

  private clear(): void {
    this.showing?.drawn.chart.remove();
    this.showing = undefined;
  }
}

export function createLightweightEngine(setup: EngineSetup): ChartEngine {
  return new LightweightEngine(setup);
}
