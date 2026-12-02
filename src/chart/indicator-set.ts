import type { Indicator, Plot, Timeframe } from '../host-contract';
import { onBarsOnly } from './on-bars-only';

/** One indicator of the reader's set: which, and whether it is hidden. */
export interface IndicatorChoice {
  id: string;
  hidden: boolean;
}

/** The indicators on a chart, in the order they were added (docs/algorithms/indicators.md). */
export type IndicatorSet = IndicatorChoice[];

/** The set a chart opens with: the remembered one without vanished ids, else the host's `shownAtStart`. */
export function startingSet(
  indicators: Indicator[],
  remembered: IndicatorSet | null,
): IndicatorSet {
  const known = new Set(indicators.map((indicator) => indicator.id));
  if (remembered) return remembered.filter((choice) => known.has(choice.id));
  return indicators
    .filter((indicator) => indicator.shownAtStart)
    .map((indicator) => ({ id: indicator.id, hidden: false }));
}

/** The set with the indicator added at the end, or removed if it was there. */
export function toggled(set: IndicatorSet, id: string): IndicatorSet {
  const without = set.filter((choice) => choice.id !== id);
  return without.length < set.length ? without : [...set, { id, hidden: false }];
}

/** The set with the indicator's hidden switch flipped, in its place. */
export function withHiddenFlipped(set: IndicatorSet, id: string): IndicatorSet {
  return set.map((choice) => (choice.id === id ? { ...choice, hidden: !choice.hidden } : choice));
}

export type IndicatorState = 'shown' | 'hidden' | 'unavailable';

/** One indicator of the set as it stands on a timeframe. */
export interface IndicatorEntry {
  indicator: Indicator;
  state: IndicatorState;
  /** Its plots on the timeframe, kept to the timeframe's bars; none when unavailable. */
  plots: Plot[];
  /** Its plots drawn on the price on the timeframe, whatever its placement. */
  pricePlots: Plot[];
  /** Why it has no plots here; empty otherwise. */
  reason: string;
}

/** Why an indicator has no plots on the timeframe: the host's words, or a plain default. */
export function unavailableReason(indicator: Indicator, timeframe: Timeframe): string {
  return indicator.unavailable?.[timeframe.id] ?? `Not on ${timeframe.label}`;
}

/** The indicator's plots on the timeframe, kept to its bars: for its pane, and for the price. */
function plotsOn(indicator: Indicator, timeframe: Timeframe) {
  const barTimes = new Set(timeframe.bars.map((bar) => bar.time));
  const onBars = (plots: Plot[] | undefined) =>
    (plots ?? []).map((plot) => onBarsOnly(plot, barTimes));
  return {
    plots: onBars(indicator.plots[timeframe.id]),
    pricePlots: onBars(indicator.pricePlots?.[timeframe.id]),
  };
}

function entryFor(
  indicator: Indicator,
  choice: IndicatorChoice,
  timeframe: Timeframe,
): IndicatorEntry {
  const drawn = plotsOn(indicator, timeframe);
  if (drawn.plots.length + drawn.pricePlots.length === 0) {
    const reason = unavailableReason(indicator, timeframe);
    return { indicator, state: 'unavailable', ...drawn, reason };
  }
  return { indicator, state: choice.hidden ? 'hidden' : 'shown', ...drawn, reason: '' };
}

/** What a set is resolved against: the host's indicators and the timeframe being shown. */
export interface SetContext {
  indicators: Indicator[];
  timeframe: Timeframe;
}

/**
 * The set's indicators as they stand on the timeframe: those placed on the price in the host's
 * order, then the others in the order added (rule 6).
 */
export function entriesFor(
  set: IndicatorSet,
  { indicators, timeframe }: SetContext,
): IndicatorEntry[] {
  const choiceOf = new Map(set.map((choice) => [choice.id, choice]));
  const entry = (indicator: Indicator, choice: IndicatorChoice) =>
    entryFor(indicator, choice, timeframe);
  const onPrice = indicators.flatMap((indicator) => {
    const choice = choiceOf.get(indicator.id);
    return choice && indicator.placement === 'price' ? [entry(indicator, choice)] : [];
  });
  const inPanes = set.flatMap((choice) => {
    const indicator = indicators.find((each) => each.id === choice.id);
    return indicator && indicator.placement === 'pane' ? [entry(indicator, choice)] : [];
  });
  return [...onPrice, ...inPanes];
}

/** A family with its indicators that match a search, for the menu. */
export interface MenuGroup {
  family: string;
  indicators: Indicator[];
}

/** The host's indicators by family, in the host's order, kept to those matching the search (rule 4). */
export function menuGroups(indicators: Indicator[], search: string): MenuGroup[] {
  const wanted = search.trim().toLowerCase();
  const matches = (indicator: Indicator) =>
    `${indicator.name} ${indicator.family}`.toLowerCase().includes(wanted);
  const groups = new Map<string, Indicator[]>();
  for (const indicator of indicators.filter(matches)) {
    groups.set(indicator.family, [...(groups.get(indicator.family) ?? []), indicator]);
  }
  return [...groups].map(([family, members]) => ({ family, indicators: members }));
}
