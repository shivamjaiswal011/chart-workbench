import type { PricePane, PriceRange } from '../engine/chart-engine';

/** How far the pointer travels vertically before a drag takes over the price (navigation.md, rule 2). */
export const TAKEOVER_PIXELS = 6;

/** A drag on the price pane's empty space, from where it began. */
export interface PricePan {
  startY: number;
  /** The price range when the drag took over; null until it has. */
  startRange: PriceRange | null;
}

/** The range moved by a pointer's vertical travel: down moves the bars down, so higher prices show. */
export function shiftedRange(range: PriceRange, travel: number, paneHeight: number): PriceRange {
  if (paneHeight <= 0) return range;
  const shift = (travel * (range.to - range.from)) / paneHeight;
  return { from: range.from + shift, to: range.to + shift };
}

/** Whether the pointer has travelled far enough vertically for the drag to take over the price. */
export function takesOver(pan: PricePan, y: number): boolean {
  return pan.startRange !== null || Math.abs(y - pan.startY) >= TAKEOVER_PIXELS;
}

/**
 * A pan to begin at this press, or null where the engine will move the price itself: it does
 * once the scale is hand-set, and the two must never act in one drag.
 */
export function beginPricePan(pane: PricePane, y: number): PricePan | null {
  return pane.fitsItself() ? { startY: y, startRange: null } : null;
}

/** Moves the price with the pointer once the drag has taken over; returns the pan as it now stands. */
export function continuePricePan(pan: PricePan, pane: PricePane, y: number): PricePan {
  if (!takesOver(pan, y)) return pan;
  const startRange = pan.startRange ?? pane.priceRange();
  if (!startRange) return pan;
  // Measured from where the drag took over, so the bars don't jump by the threshold.
  const startY = pan.startRange ? pan.startY : y;
  pane.setPriceRange(shiftedRange(startRange, y - startY, pane.size().height));
  return { startY, startRange };
}
