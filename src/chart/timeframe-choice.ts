import type { Timeframe } from '../host-contract';

/**
 * The timeframe a chart opens on (docs/algorithms/timeframes.md, rule 1): the remembered one
 * if the host still sends it with bars, else the first that has bars, else none.
 */
export function chosenTimeframe(
  timeframes: Timeframe[],
  rememberedId: string | null,
): Timeframe | undefined {
  const withBars = timeframes.filter((timeframe) => timeframe.bars.length > 0);
  return withBars.find((timeframe) => timeframe.id === rememberedId) ?? withBars[0];
}
