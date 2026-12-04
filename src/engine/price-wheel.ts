import { PRICE_PANE, type PricePane, type PriceRange } from './chart-engine';
import type { PaneSource } from './price-pane';

/** Each pixel of wheel travel stretches the price range by e^this (navigation.md, rule 3a). */
const STRETCH_PER_PIXEL = 0.002;
const PIXELS_PER_LINE = 16;
const DOM_DELTA_LINE = 1;

/** The part of a wheel event that says how far it turned. */
export interface WheelTravel {
  deltaY: number;
  deltaMode: number;
}

/** Where a wheel turns over the chart: the panes are the engine's, the scale column is ours. */
export type WheelPlace = 'panes' | 'price scale' | 'other scale';

/** The chart's geometry a wheel is placed by, in pixels from its top left. */
export interface WheelLayout {
  panesWidth: number;
  priceHeight: number;
}

/** The wheel's travel in pixels, whichever unit the browser gave it in. */
export function wheelPixels(travel: WheelTravel): number {
  return travel.deltaMode === DOM_DELTA_LINE ? travel.deltaY * PIXELS_PER_LINE : travel.deltaY;
}

/** The range stretched (positive travel) or squeezed (negative) with the anchor price kept in place. */
export function stretchedRange(range: PriceRange, anchor: number, pixels: number): PriceRange {
  const factor = Math.exp(pixels * STRETCH_PER_PIXEL);
  return {
    from: anchor - (anchor - range.from) * factor,
    to: anchor + (range.to - anchor) * factor,
  };
}

/** Whether the wheel turns over the panes, the price pane's scale or another pane's scale. */
export function wheelPlace(point: { x: number; y: number }, layout: WheelLayout): WheelPlace {
  if (point.x < layout.panesWidth) return 'panes';
  return point.y < layout.priceHeight ? 'price scale' : 'other scale';
}

function stretchPrice(pane: PricePane, y: number, pixels: number): void {
  const range = pane.priceRange();
  const anchor = pane.priceAtY(y);
  if (!range || anchor === null) return;
  pane.setPriceRange(stretchedRange(range, anchor, pixels));
}

function onWheel(event: WheelEvent, source: PaneSource, pane: PricePane): void {
  const box = source.chart.chartElement().getBoundingClientRect();
  const point = { x: event.clientX - box.left, y: event.clientY - box.top };
  const size = source.chart.paneSize(PRICE_PANE);
  const place = wheelPlace(point, { panesWidth: size.width, priceHeight: size.height });
  if (place === 'panes') return;
  // Stopped here, in the capture phase, the engine never sees it and doesn't zoom in time.
  event.preventDefault();
  event.stopPropagation();
  if (place === 'price scale') stretchPrice(pane, point.y, wheelPixels(event));
}

/**
 * Makes the wheel over the price scale stretch the price, and over the other scales do nothing
 * (rule 3a). Returns the function that takes the listener off.
 */
export function scalePriceOnWheel(
  container: HTMLElement,
  current: () => PaneSource | undefined,
  pane: PricePane,
): () => void {
  const listener = (event: WheelEvent) => {
    const source = current();
    if (source) onWheel(event, source, pane);
  };
  container.addEventListener('wheel', listener, { capture: true, passive: false });
  return () => container.removeEventListener('wheel', listener, { capture: true });
}
