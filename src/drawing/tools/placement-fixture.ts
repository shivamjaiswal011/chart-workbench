import type { PaneView, PlacedAnchor, Placement } from './tool';

/** A test pane where a price of p sits p pixels above the bottom, and bar b at x = 10b. */
export const TEST_PANE: PaneView = { width: 400, height: 300, yOfPrice: (price) => 300 - price };
const PIXELS_PER_BAR = 10;

export function placedAt(bar: number, price: number): PlacedAnchor {
  return { bar, price, x: bar * PIXELS_PER_BAR, y: TEST_PANE.yOfPrice(price) };
}

export function placementOf(...anchors: PlacedAnchor[]): Placement {
  return { anchors, pane: TEST_PANE, text: '' };
}
