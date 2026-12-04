import { describe, expect, it } from 'vitest';
import { stretchedRange, wheelPixels, wheelPlace } from './price-wheel';

const RANGE = { from: 1000, to: 1400 };
const LAYOUT = { panesWidth: 800, priceHeight: 300 };

describe('the wheel over the price scale (navigation.md, rule 3a)', () => {
  it('stretches the range on a wheel down and squeezes it on a wheel up', () => {
    const down = stretchedRange(RANGE, 1200, 100);
    const up = stretchedRange(RANGE, 1200, -100);
    expect(down.to - down.from).toBeGreaterThan(400);
    expect(up.to - up.from).toBeLessThan(400);
  });

  it('keeps the price under the cursor where it was', () => {
    const stretched = stretchedRange(RANGE, 1100, 100);
    const shareBelow = (1100 - stretched.from) / (stretched.to - stretched.from);
    expect(shareBelow).toBeCloseTo(0.25);
  });

  it('counts a delta given in lines as 16 pixels a line', () => {
    expect(wheelPixels({ deltaY: 3, deltaMode: 1 })).toBe(48);
    expect(wheelPixels({ deltaY: 40, deltaMode: 0 })).toBe(40);
  });

  it('leaves a wheel over the panes to the engine and takes one over the scale column', () => {
    expect(wheelPlace({ x: 799, y: 100 }, LAYOUT)).toBe('panes');
    expect(wheelPlace({ x: 820, y: 100 }, LAYOUT)).toBe('price scale');
    expect(wheelPlace({ x: 820, y: 350 }, LAYOUT)).toBe('other scale');
  });
});
