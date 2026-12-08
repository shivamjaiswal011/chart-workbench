import type { ChartInput, Timeframe } from '../host-contract';

/**
 * The timeframe a chart opens on (docs/algorithms/timeframes.md, rule 1): the remembered one
 * if the host still sends it with bars, else the one the host opens on, else the first that
 * has bars, else none.
 */
export function chosenTimeframe(
  input: Pick<ChartInput, 'timeframes' | 'opensOn'>,
  rememberedId: string | null,
): Timeframe | undefined {
  const withBars = input.timeframes.filter((timeframe) => timeframe.bars.length > 0);
  const named = (id: string | null | undefined) => withBars.find((each) => each.id === id);
  return named(rememberedId) ?? named(input.opensOn) ?? withBars[0];
}
