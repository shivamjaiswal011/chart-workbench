import type { Time } from './drawing/model';
import type { TimeLabels, ValueFormat } from './host-contract';

const MINUS = '−';
const PRICE_FORMAT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const CLOCK_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});
const COMPACT_STEPS: [number, string][] = [
  [1e9, 'B'],
  [1e6, 'M'],
  [1e3, 'K'],
];
const PERCENT_DECIMALS = 1;
const MULTIPLE_DECIMALS = 1;

/** A price with thousands separators and two decimals: "1,412.50". */
export function formatPrice(price: number): string {
  return PRICE_FORMAT.format(price).replace('-', MINUS);
}

/** A large count shortened: "8.20M", "12.50K", "640". */
export function formatCompact(value: number): string {
  const size = Math.abs(value);
  const step = COMPACT_STEPS.find(([threshold]) => size >= threshold);
  const text = step ? (size / step[0]).toFixed(2) + step[1] : size.toFixed(0);
  return (value < 0 ? MINUS : '') + text;
}

/** A ratio as a signed percent: 0.12 is "+12.0%". */
export function formatPercent(ratio: number): string {
  const percent = ratio * 100;
  return (percent >= 0 ? '+' : MINUS) + Math.abs(percent).toFixed(PERCENT_DECIMALS) + '%';
}

/** A plot's value as its host asked. A number is never shortened: a price of 1,412.50 must read in full. */
export function formatValue(value: number, format: ValueFormat = 'number'): string {
  if (format === 'percent') return formatPercent(value);
  return format === 'compact' ? formatCompact(value) : formatPrice(value);
}

/** A bar's time for the legend: "12 Nov 2026", "Bar 12" where dates are hidden, or "2 Dec 2026, 10:50" for an intraday bar. */
export function formatTimeLabel(time: Time, timeLabels: TimeLabels): string {
  if (timeLabels === 'barNumbers') return `Bar ${time}`;
  const date = new Date(typeof time === 'number' ? time * 1000 : `${time}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return String(time);
  return (timeLabels === 'clock' ? CLOCK_FORMAT : DATE_FORMAT).format(date);
}

/** A price change with its sign always shown: "+10.00", "−5.00". */
export function formatSignedPrice(change: number): string {
  return (change >= 0 ? '+' : MINUS) + formatPrice(Math.abs(change));
}

/** A multiple such as a reward to risk: "2.0", or "−0.5" with a true minus. */
export function formatMultiple(multiple: number): string {
  return (multiple < 0 ? MINUS : '') + Math.abs(multiple).toFixed(MULTIPLE_DECIMALS);
}
