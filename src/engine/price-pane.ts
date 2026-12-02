import type {
  IChartApi,
  ISeriesApi,
  ISeriesPrimitive,
  Logical,
  SeriesType,
  Time as EngineTime,
} from 'lightweight-charts';
import { PRICE_PANE, type OverlayPainter, type PricePane } from './chart-engine';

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

/** The price pane of whichever chart is being shown; before the first `show` every answer is empty. */
export function createPricePane(
  current: () => PaneSource | undefined,
  overlay: Overlay,
): PricePane {
  return {
    size: () => current()?.chart.paneSize(PRICE_PANE) ?? NO_SIZE,
    xOfBar: (position) =>
      current()
        ?.chart.timeScale()
        .logicalToCoordinate(position as Logical) ?? null,
    barAtX: (x) => roundedBar(current(), x),
    yOfPrice: (price) => current()?.candles.priceToCoordinate(price) ?? null,
    priceAtY: (y) => current()?.candles.coordinateToPrice(y) ?? null,
    setOverlay: overlay.setPainter,
    repaint: overlay.repaint,
    holdView: (held) => holdView(current(), held),
  };
}
