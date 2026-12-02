import { describe, expect, it } from 'vitest';
import type { PricePane, PriceRange } from '../engine/chart-engine';
import {
  beginPricePan,
  continuePricePan,
  shiftedRange,
  takesOver,
  TAKEOVER_PIXELS,
} from './price-pan';

const RANGE: PriceRange = { from: 1000, to: 1400 };

/** A price pane 400 px tall holding RANGE, recording the ranges it is asked to show. */
function paneThat(fitsItself: boolean) {
  const shown: PriceRange[] = [];
  const pane = {
    size: () => ({ width: 800, height: 400 }),
    fitsItself: () => fitsItself,
    priceRange: () => RANGE,
    setPriceRange: (range: PriceRange) => void shown.push(range),
  } as unknown as PricePane;
  return { pane, shown };
}

describe('moving the price by a vertical drag', () => {
  it("shows higher prices for a drag down and lower for a drag up, at the pane's prices per pixel", () => {
    expect(shiftedRange(RANGE, 100, 400)).toEqual({ from: 1100, to: 1500 });
    expect(shiftedRange(RANGE, -50, 400)).toEqual({ from: 950, to: 1350 });
  });

  it('shifts nothing on a pane with no height', () => {
    expect(shiftedRange(RANGE, 100, 0)).toEqual(RANGE);
  });

  it('takes over only once the pointer has travelled six pixels vertically', () => {
    const pan = { startY: 200, startRange: null };
    expect(takesOver(pan, 200 + TAKEOVER_PIXELS - 1)).toBe(false);
    expect(takesOver(pan, 200 - TAKEOVER_PIXELS)).toBe(true);
  });

  it('is left to the engine once the scale is hand-set', () => {
    expect(beginPricePan(paneThat(false).pane, 200)).toBeNull();
    expect(beginPricePan(paneThat(true).pane, 200)).toEqual({ startY: 200, startRange: null });
  });

  it('does not move the price for a sideways drag with a little drift', () => {
    const { pane, shown } = paneThat(true);
    continuePricePan({ startY: 200, startRange: null }, pane, 203);
    expect(shown).toEqual([]);
  });

  it('moves the price from where it took over, without a jump, and keeps following', () => {
    const { pane, shown } = paneThat(true);
    const tookOver = continuePricePan({ startY: 200, startRange: null }, pane, 210);
    expect(shown.at(-1)).toEqual(RANGE);
    continuePricePan(tookOver, pane, 310);
    expect(shown.at(-1)).toEqual({ from: 1100, to: 1500 });
  });
});
