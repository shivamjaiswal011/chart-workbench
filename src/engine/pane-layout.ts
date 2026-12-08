import type { ChartContent } from './chart-engine';

const TIME_AXIS_HEIGHT = 28;
const SEPARATOR_HEIGHT = 1;

/** Whether the content has a volume pane: none when no bar traded (a volume height of 0). */
export const showsVolume = (content: ChartContent) => content.volumeHeight > 0;

/** Every pane's height, top to bottom: price, volume if it is shown, then the content's panes. */
export function paneHeights(content: ChartContent): number[] {
  const volume = showsVolume(content) ? [content.volumeHeight] : [];
  return [content.priceHeight, ...volume, ...content.panes.map((pane) => pane.height)];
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
