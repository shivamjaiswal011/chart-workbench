import type { Time } from '../drawing/model';
import type { Plot } from '../host-contract';

function kept<Item extends { time: Time }>(
  items: Item[],
  barTimes: Set<Time>,
  what: string,
): Item[] {
  const onBars = items.filter((item) => barTimes.has(item.time));
  const dropped = items.length - onBars.length;
  if (dropped > 0)
    console.warn(
      `chart-workbench: dropped ${dropped} ${what} at times the timeframe has no bar for`,
    );
  return onBars;
}

/**
 * The plot without the points or marks at times the timeframe has no bar for. The engine
 * would open a gap in every pane for such a time (host contract, rule 1).
 */
export function onBarsOnly(plot: Plot, barTimes: Set<Time>): Plot {
  if (plot.kind === 'guide' || plot.kind === 'span') return plot;
  if (plot.kind === 'dots' || plot.kind === 'arrows') {
    return { ...plot, marks: kept(plot.marks, barTimes, `${plot.kind}`) };
  }
  return { ...plot, points: kept(plot.points, barTimes, `${plot.kind} points`) };
}
