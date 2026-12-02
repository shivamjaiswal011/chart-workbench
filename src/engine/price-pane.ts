import type {
  IChartApi,
  ISeriesApi,
  ISeriesPrimitive,
  Logical,
  SeriesType,
  Time as EngineTime,
} from 'lightweight-charts';
import { PRICE_PANE, type OverlayPainter, type PricePane, type PriceRange } from './chart-engine';

/** The vendor's chart and its candle series, while one is being shown. */
export interface PaneSource {
  chart: IChartApi;
  candles: ISeriesApi<SeriesType>;
}

/** The slice of the engine's paint target the overlay uses. */
interface PaintTarget {
  useMediaCoordinateSpace: (paint: (scope: { context: CanvasRenderingContext2D }) => void) => void;
}

/** The overlay as the engine's primitive: it repaints with the chart, so it follows every zoom and pan. */
export class Overlay {
  private painter: OverlayPainter = () => {};
  private requestUpdate: () => void = () => {};

  /** The object the engine attaches to the candle series. */
  get primitive(): ISeriesPrimitive<EngineTime> {
    return this as unknown as ISeriesPrimitive<EngineTime>;
  }

  attached(param: { requestUpdate: () => void }): void {
    this.requestUpdate = param.requestUpdate;
  }

  detached(): void {
    this.requestUpdate = () => {};
  }

  paneViews() {
    const draw = (target: PaintTarget) =>
      target.useMediaCoordinateSpace(({ context }) => this.painter(context));
    return [{ zOrder: () => 'top' as const, renderer: () => ({ draw }) }];
  }

  setPainter = (painter: OverlayPainter): void => {
    this.painter = painter;
  };

  repaint = (): void => this.requestUpdate();
}

export function createOverlay(): Overlay {
  return new Overlay();
}

const NO_SIZE = { width: 0, height: 0 };

function roundedBar(source: PaneSource | undefined, x: number): number | null {
  const logical = source?.chart.timeScale().coordinateToLogical(x) ?? null;
  return logical === null ? null : Math.round(logical);
}

function holdView(source: PaneSource | undefined, held: boolean): void {
  source?.chart.applyOptions({ handleScroll: !held, handleScale: !held });
}

function setPriceRange(source: PaneSource | undefined, range: PriceRange): void {
  const scale = source?.candles.priceScale();
  scale?.setAutoScale(false);
  scale?.setVisibleRange(range);
}

/** The pane's two scales, each read both ways. */
function scales(current: () => PaneSource | undefined) {
  const time = () => current()?.chart.timeScale();
  return {
    size: () => current()?.chart.paneSize(PRICE_PANE) ?? NO_SIZE,
    xOfBar: (position: number) => time()?.logicalToCoordinate(position as Logical) ?? null,
    barAtX: (x: number) => roundedBar(current(), x),
    yOfPrice: (price: number) => current()?.candles.priceToCoordinate(price) ?? null,
    priceAtY: (y: number) => current()?.candles.coordinateToPrice(y) ?? null,
  };
}

/** The price pane of whichever chart is being shown; before the first `show` every answer is empty. */
export function createPricePane(
  current: () => PaneSource | undefined,
  overlay: Overlay,
): PricePane {
  const priceScale = () => current()?.candles.priceScale();
  return {
    ...scales(current),
    setOverlay: overlay.setPainter,
    repaint: overlay.repaint,
    holdView: (held) => holdView(current(), held),
    fitsItself: () => priceScale()?.options().autoScale ?? true,
    priceRange: () => priceScale()?.getVisibleRange() ?? null,
    setPriceRange: (range) => setPriceRange(current(), range),
  };
}
