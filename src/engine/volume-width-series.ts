import {
  customSeriesDefaultOptions,
  type CustomData,
  type CustomSeriesOptions,
  type ICustomSeriesPaneRenderer,
  type ICustomSeriesPaneView,
  type PaneRendererCustomData,
  type PriceToCoordinateConverter,
  type Time,
} from 'lightweight-charts';

/** One bar as the Volume width series draws it: its prices, its share of the slot and its colour. */
export interface VolumeWidthBar extends CustomData<Time> {
  open: number;
  high: number;
  low: number;
  close: number;
  /** The share of its slot the box fills: the host's `volumeWidth`. */
  share: number;
  /** The box's colour. Not `color`: the engine reads that as the series' own price-line colour. */
  fill: string;
}

/** Where a bar's box and wick sit, in device pixels. */
export interface BoxPlace {
  left: number;
  width: number;
  top: number;
  height: number;
  wickLeft: number;
  wickWidth: number;
  wickTop: number;
  wickHeight: number;
}

/** A bar's slot and where its prices land on the pane, in device pixels. */
export interface BarGeometry {
  centre: number;
  slot: number;
  pixelRatio: number;
  /** The y of the open, high, low and close. */
  ys: { open: number; high: number; low: number; close: number };
}

// A full share leaves a gap to the next bar, as candles do; nothing is ever drawn under a pixel.
const SLOT_FILL = 0.9;

/** The box of a bar: as wide as its share of the slot, at least one pixel; its wick one pixel wide. */
export function boxPlace(share: number, geometry: BarGeometry): BoxPlace {
  const { centre, slot, pixelRatio, ys } = geometry;
  const width = Math.max(pixelRatio, Math.round(slot * SLOT_FILL * share));
  const top = Math.min(ys.open, ys.close);
  const wickWidth = Math.max(1, Math.floor(pixelRatio));
  return {
    left: Math.round(centre - width / 2),
    width,
    top,
    height: Math.max(pixelRatio, Math.abs(ys.open - ys.close)),
    wickLeft: Math.round(centre - wickWidth / 2),
    wickWidth,
    wickTop: ys.high,
    wickHeight: Math.max(pixelRatio, ys.low - ys.high),
  };
}

/** The canvas a pane hands its renderer: drawn on in device pixels. */
interface BitmapTarget {
  useBitmapCoordinateSpace: (
    paint: (scope: {
      context: CanvasRenderingContext2D;
      horizontalPixelRatio: number;
      verticalPixelRatio: number;
    }) => void,
  ) => void;
}

/** The device-pixel ratios of the canvas being drawn on. */
interface Ratios {
  horizontal: number;
  vertical: number;
}

class VolumeWidthRenderer implements ICustomSeriesPaneRenderer {
  data: PaneRendererCustomData<Time, VolumeWidthBar> | null = null;

  draw(target: BitmapTarget, toY: PriceToCoordinateConverter): void {
    const data = this.data;
    const range = data?.visibleRange;
    if (!data || !range) return;
    target.useBitmapCoordinateSpace(({ context, horizontalPixelRatio, verticalPixelRatio }) => {
      const ratios = { horizontal: horizontalPixelRatio, vertical: verticalPixelRatio };
      for (let index = range.from; index < range.to; index++) {
        const item = data.bars[index];
        if (item) paintBar(context, { item, data, toY, ratios });
      }
    });
  }
}

/** One bar to paint, with the pane's spacing and how prices and pixels convert. */
interface BarToPaint {
  item: PaneRendererCustomData<Time, VolumeWidthBar>['bars'][number];
  data: PaneRendererCustomData<Time, VolumeWidthBar>;
  toY: PriceToCoordinateConverter;
  ratios: Ratios;
}

function paintBar(context: CanvasRenderingContext2D, bar: BarToPaint): void {
  const { item, data, toY, ratios } = bar;
  const ys = pricesAt(item.originalData, toY, ratios.vertical);
  if (!ys) return;
  const slot = data.barSpacing * data.conflationFactor * ratios.horizontal;
  const geometry = { centre: item.x * ratios.horizontal, slot, pixelRatio: ratios.horizontal, ys };
  paintBox(context, item.originalData.fill, boxPlace(item.originalData.share, geometry));
}

function pricesAt(
  bar: VolumeWidthBar,
  toY: PriceToCoordinateConverter,
  ratio: number,
): BarGeometry['ys'] | null {
  const open = toY(bar.open);
  const high = toY(bar.high);
  const low = toY(bar.low);
  const close = toY(bar.close);
  if (open === null || high === null || low === null || close === null) return null;
  return { open: open * ratio, high: high * ratio, low: low * ratio, close: close * ratio };
}

function paintBox(context: CanvasRenderingContext2D, colour: string, place: BoxPlace): void {
  context.fillStyle = colour;
  context.fillRect(place.wickLeft, place.wickTop, place.wickWidth, place.wickHeight);
  context.fillRect(place.left, place.top, place.width, place.height);
}

/** The series that draws each bar as a box as wide as its volume share (ADR-0006, option 1). */
export class VolumeWidthView implements ICustomSeriesPaneView<Time, VolumeWidthBar> {
  private readonly drawer = new VolumeWidthRenderer();

  renderer(): ICustomSeriesPaneRenderer {
    return this.drawer;
  }

  update(data: PaneRendererCustomData<Time, VolumeWidthBar>): void {
    this.drawer.data = data;
  }

  priceValueBuilder(bar: VolumeWidthBar): number[] {
    return [bar.low, bar.high, bar.close];
  }

  isWhitespace(bar: VolumeWidthBar | { time: Time }): bar is { time: Time } {
    return (bar as Partial<VolumeWidthBar>).close === undefined;
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, priceLineVisible: false };
  }
}
