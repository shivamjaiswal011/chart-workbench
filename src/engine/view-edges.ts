import { lastIndexAtOrBefore } from '../drawing/anchor-position';
import type { Time } from '../drawing/model';

/** One edge of a chart's view: a bar's time and how far past that bar the edge sits, in bars. */
export interface ViewEdge {
  time: Time;
  /** Fractional; negative when the edge sits before the bar. */
  barsPast: number;
}

/** The stretch of the time axis on screen, as another chart can place it on its own bars. */
export interface ViewEdges {
  from: ViewEdge;
  to: ViewEdge;
}

/** A view in bar positions from the first bar: the engine's own measure. */
export interface BarRange {
  from: number;
  to: number;
}

/** The view a chart opens on: its latest `opensOn` bars and the room the engine leaves after the
 * last; null when every bar fits (no `opensOn`, or no more bars than it). */
export function openingRange(
  barCount: number,
  opensOn: number | undefined,
  roomAfter: number,
): BarRange | null {
  if (opensOn === undefined || barCount <= opensOn) return null;
  return { from: barCount - opensOn, to: barCount - 1 + roomAfter };
}

/** A linked chart's view: its edges, and the timeframe and bars they were counted on. */
export interface LinkedView {
  timeframe: string;
  edges: ViewEdges;
  /** The leading chart's bar times, to count the bars it has beyond a follower's ends. */
  times: Time[];
}

function edgeAt(times: Time[], position: number): ViewEdge {
  const index = Math.max(0, Math.min(Math.round(position), times.length - 1));
  return { time: times[index] as Time, barsPast: position - index };
}

/**
 * Where the edge sits on these bars. Beyond the first or last bar it counts the leading chart's
 * bars out there, so each date stays where it is on the leading chart (rule 21).
 */
function positionOf(times: Time[], edge: ViewEdge, leading: Time[]): number {
  const first = times[0] as Time;
  const last = times.length - 1;
  const index = lastIndexAtOrBefore(times, edge.time);
  if (index === undefined) {
    const before = leading.filter((time) => time >= edge.time && time < first).length;
    return edge.barsPast - before;
  }
  if (index < last) return index + edge.barsPast;
  const after = leading.filter((time) => time > (times[last] as Time) && time <= edge.time).length;
  return last + after + edge.barsPast;
}

/** The range's edges on these bars, or null when there are no bars. */
export function edgesOfRange(times: Time[], range: BarRange): ViewEdges | null {
  if (times.length === 0) return null;
  return { from: edgeAt(times, range.from), to: edgeAt(times, range.to) };
}

/**
 * Where the linked view falls on these bars, of the timeframe given, or null when there are no
 * bars (rule 21). Bars past, and the leading chart's bars, count only on the same timeframe.
 */
export function rangeOnBars(times: Time[], timeframe: string, view: LinkedView): BarRange | null {
  if (times.length === 0) return null;
  const sameTimeframe = view.timeframe === timeframe;
  const leading = sameTimeframe ? view.times : [];
  const place = (edge: ViewEdge) =>
    positionOf(times, sameTimeframe ? edge : { time: edge.time, barsPast: 0 }, leading);
  return { from: place(view.edges.from), to: place(view.edges.to) };
}

/** Whether a container with no width before has one now: a hidden chart being shown. */
export function isFirstShown(widthBefore: number, widthNow: number): boolean {
  return widthBefore === 0 && widthNow > 0;
}
