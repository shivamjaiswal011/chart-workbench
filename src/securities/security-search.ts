import type { Security } from '../host-contract';

/** The most rows the picker shows at once (securities-grid-and-layouts.md, rule 1). */
export const MOST_SHOWN = 50;

/**
 * The securities whose name or detail holds the text, whatever the case: names that start with
 * it first, each group in the host's order, at most MOST_SHOWN. Empty text matches all.
 */
export function matchingSecurities(securities: Security[], search: string): Security[] {
  const wanted = search.trim().toLowerCase();
  const startsWith = (security: Security) => security.name.toLowerCase().startsWith(wanted);
  const holds = (security: Security) =>
    `${security.name} ${security.detail ?? ''}`.toLowerCase().includes(wanted);
  const leading = securities.filter(startsWith);
  const others = securities.filter((security) => !startsWith(security) && holds(security));
  return [...leading, ...others].slice(0, MOST_SHOWN);
}

/** How many of the securities match the text, beyond the cap on what is shown. */
export function matchCount(securities: Security[], search: string): number {
  const wanted = search.trim().toLowerCase();
  const holds = (security: Security) =>
    `${security.name} ${security.detail ?? ''}`.toLowerCase().includes(wanted);
  return securities.filter(holds).length;
}
