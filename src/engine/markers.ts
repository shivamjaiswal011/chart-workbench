import type { SeriesMarker, Time as EngineTime } from 'lightweight-charts';
import type { Mark } from '../host-contract';

const SIDE_POSITION = { above: 'aboveBar', below: 'belowBar', on: 'inBar' } as const;

function dotMarker(mark: Mark, fallbackColour: string): SeriesMarker<EngineTime> {
  const base = { time: mark.time as EngineTime, position: SIDE_POSITION[mark.side] };
  return { ...base, shape: 'circle', color: mark.colour ?? fallbackColour, text: mark.label ?? '' };
}

function arrowMarker(mark: Mark, colour: string): SeriesMarker<EngineTime> {
  const base = { time: mark.time as EngineTime, position: SIDE_POSITION[mark.side] };
  const shape = mark.side === 'above' ? 'arrowDown' : 'arrowUp';
  return { ...base, shape, color: colour, text: mark.text };
}

/** What a set of marks is drawn as, and the colour a mark without its own takes. */
export interface MarkLook {
  kind: 'dots' | 'arrows';
  colour: string;
}

/** The engine's markers for the marks, in time order as the engine requires. */
export function engineMarkers(marks: Mark[], look: MarkLook): SeriesMarker<EngineTime>[] {
  const shapeOf = look.kind === 'dots' ? dotMarker : arrowMarker;
  const inTimeOrder = [...marks].sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
  return inTimeOrder.map((mark) => shapeOf(mark, look.colour));
}
