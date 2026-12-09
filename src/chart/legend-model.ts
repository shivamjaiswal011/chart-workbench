import type { Time } from '../drawing/model';
import type { Bar, Indicator, Plot, TimeLabels } from '../host-contract';
import { formatCompact, formatPrice, formatTimeLabel, formatValue } from '../format-values';

/** One piece of a legend row: words, how strongly they read, and an optional dot before them. */
export interface LegendPart {
  text: string;
  weight: 'value' | 'label' | 'muted';
  dotColour?: string;
}

export type LegendRow = LegendPart[];

/** What the legend reads: the bar under the cursor, and the price at the cursor if on the price pane. */
export interface LegendReading {
  bar: Bar;
  cursorPrice: number | null;
  timeLabels: TimeLabels;
}

const part = (text: string, weight: LegendPart['weight'], dotColour?: string): LegendPart => ({
  text,
  weight,
  dotColour,
});

/** "12 Nov 2026 · 1,412.50" then the bar's open, high, low and close. */
export function priceHeadline(reading: LegendReading): LegendRow {
  const { bar } = reading;
  const price = reading.cursorPrice ?? bar.close;
  const headline = `${formatTimeLabel(bar.time, reading.timeLabels)} · ${formatPrice(price)}`;
  const range = `O ${formatPrice(bar.open)} H ${formatPrice(bar.high)} L ${formatPrice(bar.low)} C ${formatPrice(bar.close)}`;
  return [part(headline, 'value'), part(range, 'muted')];
}

/** "Volume 8.20M" then each part's share of it ("Delivered 54%"). */
export function volumeRow(bar: Bar): LegendRow {
  // A share of no volume has no meaning, so a bar that didn't trade shows none.
  const parts = bar.volume > 0 ? (bar.volumeParts ?? []) : [];
  const shares = parts.map(({ label, value }) =>
    part(`${label} ${Math.round((value / bar.volume) * 100)}%`, 'muted'),
  );
  return [part('Volume', 'label'), part(formatCompact(bar.volume), 'value'), ...shares];
}

type ValuePlot = Extract<Plot, { kind: 'line' | 'histogram' | 'strip' }>;

/** A strip's colour as its key's words; a line's or a histogram's value in its format. */
function readingParts(plot: ValuePlot, time: Time): LegendPart[] {
  const point = plot.points.find((candidate) => candidate.time === time);
  if (point?.value === undefined) return [];
  if (plot.kind === 'strip') {
    const meaning = plot.key.find((entry) => entry.colour === point.colour);
    return meaning ? [part(meaning.label, 'value', meaning.colour)] : [];
  }
  const colour = plot.kind === 'line' ? plot.colour : point.colour;
  const value = formatValue(point.value, plot.format);
  // The dot goes before the plot's name, or before the value when the plot has none.
  return plot.name
    ? [part(plot.name, 'label', colour), part(value, 'value')]
    : [part(value, 'value', colour)];
}

/** What a plot says at the time: its dots' words, its value, or nothing for what is only drawn. */
function valueParts(plot: Plot, time: Time): LegendPart[] {
  if (plot.kind === 'dots') {
    const here = plot.marks.filter((mark) => mark.time === time);
    return here.map((mark) => part(mark.text, 'label', mark.colour));
  }
  const isOnlyDrawn =
    plot.kind === 'guide' ||
    plot.kind === 'span' ||
    plot.kind === 'arrows' ||
    (plot.kind === 'line' && plot.quiet);
  return isOnlyDrawn ? [] : readingParts(plot, time);
}

/** An indicator that isn't drawn right now: its name and, where it has one, the reason. */
export function greyedRow(name: string, reason: string): LegendRow {
  return reason ? [part(name, 'muted'), part(reason, 'muted')] : [part(name, 'muted')];
}

/** An indicator's name, then each of its plots' values and dots at the time. */
export function indicatorRow(indicator: Indicator, plots: Plot[], time: Time): LegendRow {
  return [part(indicator.name, 'label'), ...plots.flatMap((plot) => valueParts(plot, time))];
}
