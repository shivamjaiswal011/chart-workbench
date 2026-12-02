import type { Anchor, Time } from './model';

/** One timeframe's time axis as an anchor is placed on it (docs/algorithms/timeframes.md). */
export interface Timeline {
  /** The bars' times, in order. */
  times: Time[];
  /** By `position`, an anchor's time is its bar's number (a chart that hides its dates). */
  anchorBy: 'time' | 'position';
  /** Whether this is the timeframe the drawing was made on: `barsPast` counts only there. */
  isWhereDrawn: boolean;
}

/** The index of the last bar at or before `time`, or undefined when `time` is before every bar. */
export function lastIndexAtOrBefore(times: Time[], time: Time): number | undefined {
  let low = 0;
  let high = times.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if ((times[middle] as Time) <= time) low = middle + 1;
    else high = middle - 1;
  }
  return high >= 0 ? high : undefined;
}

/** Where the anchor sits on the time axis, in bars, or undefined when the timeline can't hold it. */
export function axisPosition(anchor: Anchor, timeline: Timeline): number | undefined {
  if (timeline.anchorBy === 'position') return Number(anchor.time) + anchor.barsPast;
  const bar = lastIndexAtOrBefore(timeline.times, anchor.time);
  if (bar === undefined) return undefined;
  return bar + (timeline.isWhereDrawn ? anchor.barsPast : 0);
}

/** A click on the time axis, in bars from the first bar; it may fall outside the bars. */
export interface AxisClick {
  bar: number;
  price: number;
}

/** The anchor for a click: left of the first bar it takes the first bar, right of the last it counts bars past it. */
export function anchorForClick(click: AxisClick, timeline: Timeline): Anchor {
  const lastBar = timeline.times.length - 1;
  const bar = Math.max(0, Math.min(click.bar, lastBar));
  const barsPast = Math.max(0, click.bar - lastBar);
  const time = timeline.anchorBy === 'position' ? bar : (timeline.times[bar] as Time);
  return { time, price: click.price, barsPast };
}
