import { ChartInputError } from './chart-input-error';
import type { Bar, ChartInput, Timeframe } from './host-contract';
import { assertIndicatorPlots } from './validate-plots';

export { ChartInputError };

const BAR_NUMBERS: (keyof Bar)[] = ['open', 'high', 'low', 'close', 'volume'];

function assertBar(bar: Bar, where: string): void {
  if (typeof bar !== 'object' || bar === null) throw new ChartInputError(`${where} must be a bar`);
  if (typeof bar.time !== 'string' && typeof bar.time !== 'number') {
    throw new ChartInputError(`${where}.time must be a date string or a number`);
  }
  for (const field of BAR_NUMBERS) {
    if (!Number.isFinite(bar[field]))
      throw new ChartInputError(`${where}.${field} must be a number`);
  }
  assertVolumeWidth(bar, where);
}

function assertVolumeWidth(bar: Bar, where: string): void {
  const width = bar.volumeWidth;
  if (width !== undefined && !(Number.isFinite(width) && width > 0 && width <= 1))
    throw new ChartInputError(`${where}.volumeWidth must be a share above 0 and at most 1`);
}

function assertOpensOn(timeframe: Timeframe, where: string): void {
  const { opensOn } = timeframe;
  if (opensOn !== undefined && !(Number.isInteger(opensOn) && opensOn > 0))
    throw new ChartInputError(`${where}.opensOn must be a whole number of bars above 0`);
}

function assertBarsInOrder(timeframe: Timeframe, where: string): void {
  if (!Array.isArray(timeframe?.bars)) throw new ChartInputError(`${where}.bars must be a list`);
  assertOpensOn(timeframe, where);
  timeframe.bars.forEach((bar, index) => {
    assertBar(bar, `${where}.bars[${index}]`);
    const previous = timeframe.bars[index - 1];
    if (previous && !(previous.time < bar.time)) {
      throw new ChartInputError(`${where}.bars[${index}].time must be after the bar before it`);
    }
  });
}

function assertUniqueIds(items: { id: string }[], where: string): void {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (seen.has(id)) throw new ChartInputError(`${where} has two entries with the id "${id}"`);
    seen.add(id);
  }
}

/** Throws a ChartInputError naming the first field that can't be drawn. */
export function assertChartInput(input: ChartInput): void {
  if (!Array.isArray(input?.timeframes) || input.timeframes.length === 0) {
    throw new ChartInputError('timeframes must hold at least one timeframe');
  }
  if (!Array.isArray(input.indicators)) throw new ChartInputError('indicators must be a list');
  assertUniqueIds(input.timeframes, 'timeframes');
  assertUniqueIds(input.indicators, 'indicators');
  input.timeframes.forEach((timeframe, index) =>
    assertBarsInOrder(timeframe, `timeframes[${index}]`),
  );
  input.indicators.forEach((indicator, index) =>
    assertIndicatorPlots(indicator, `indicators[${index}]`),
  );
}
