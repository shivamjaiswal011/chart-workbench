import type { BarShape, Timeframe } from '../host-contract';

/** Whether the timeframe can be drawn in Volume width: every bar carries its width (ADR-0006). */
export function carriesWidths(timeframe: Timeframe): boolean {
  return timeframe.bars.length > 0 && timeframe.bars.every((bar) => bar.volumeWidth !== undefined);
}

/** The shape drawn: the reader's, unless the timeframe can't be drawn in it. */
export function shownShape(chosen: BarShape, timeframe: Timeframe): BarShape {
  return chosen === 'volumeWidth' && carriesWidths(timeframe) ? 'volumeWidth' : 'candles';
}
