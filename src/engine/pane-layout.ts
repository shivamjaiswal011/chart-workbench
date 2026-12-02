import type { ChartContent } from './chart-engine';

const TIME_AXIS_HEIGHT = 28;
const SEPARATOR_HEIGHT = 1;

/** Every pane's height, top to bottom: price, volume, then the content's panes. */
export function paneHeights(content: ChartContent): number[] {
  return [content.priceHeight, content.volumeHeight, ...content.panes.map((pane) => pane.height)];
}

export function totalHeight(content: ChartContent): number {
  const heights = paneHeights(content);
  const separators = (heights.length - 1) * SEPARATOR_HEIGHT;
  return heights.reduce((sum, height) => sum + height, 0) + separators + TIME_AXIS_HEIGHT;
}

/** Each pane's top edge, from the heights asked for: known before the page has laid the chart out. */
export function paneTops(content: ChartContent): number[] {
  const tops: number[] = [];
  let top = 0;
  for (const height of paneHeights(content)) {
    tops.push(top);
    top += height + SEPARATOR_HEIGHT;
  }
  return tops;
}
