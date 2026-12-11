import { describe, expect, it } from 'vitest';
import { boxPlace } from './volume-width-series';

const geometry = {
  centre: 100,
  slot: 20,
  pixelRatio: 2,
  ys: { open: 50, high: 40, low: 90, close: 70 },
};

describe('a volume-width box', () => {
  it('is its share of the slot wide, centred on the bar, from open to close', () => {
    const place = boxPlace(0.5, geometry);
    expect(place.width).toBe(9);
    expect(place.left).toBe(Math.round(100 - 4.5));
    expect([place.top, place.height]).toEqual([50, 20]);
  });

  it('leaves a gap to the next bar at a full share', () => {
    expect(boxPlace(1, geometry).width).toBeLessThan(geometry.slot);
  });

  it('is never narrower than a device pixel, nor flatter than one', () => {
    const flat = { ...geometry, ys: { open: 60, high: 60, low: 60, close: 60 } };
    const place = boxPlace(0.001, flat);
    expect(place.width).toBe(2);
    expect(place.height).toBe(2);
    expect(place.wickHeight).toBe(2);
  });

  it('draws the wick from high to low, one pixel wide at the centre', () => {
    const place = boxPlace(0.5, geometry);
    expect([place.wickTop, place.wickHeight, place.wickWidth]).toEqual([40, 50, 2]);
  });
});
