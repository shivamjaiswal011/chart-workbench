# ADR-0007: A timeframe opens on its latest bars
Status: accepted 2026-12-11 (owner, with wyckoff-screener ADR-0033)
Date: 2026-12-11

## Context
wyckoff-screener drops its Period choice and hands every chart all its stored bars, about ten years (its ADR-0033). The engine opens a chart fitted to every bar (`src/engine/lightweight-draw.ts`, `fitContent`), so 2,500 daily bars open crushed to a few pixels each.

## Options
1. **The host sends fewer bars.** The reader then can't scroll back, which is what the host asked to end.
2. **A timeframe says how many of its latest bars the chart opens on (`opensOn`).** The rest are loaded and a scroll away.
3. **The library picks a bar width.** It works without the host, but a host knows what a year is on its timeframe; the library doesn't.

## Decision
Option 2: `Timeframe.opensOn`, a whole number above 0; left out, every bar fits as before. It applies when a chart is drawn on the timeframe with a fresh view, and when a chart drawn hidden first gets a width. A change of indicators keeps the view, as before (indicators.md, rule 9).

## Why
It keeps the library computing nothing of its own (the one rule): the host says how much is a year.

## Consequences
A bad `opensOn` (0, negative, a fraction, text) is refused at `create` by name.

## Revisit when
A host needs to open on a date rather than a count of bars.
