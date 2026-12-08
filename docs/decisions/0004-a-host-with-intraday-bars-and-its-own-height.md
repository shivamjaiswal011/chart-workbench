# ADR-0004: A host with intraday bars, a height of its own, and two charts on a phone

Status: accepted (owner, 2026-12-08: "I accept all the changes")
Date: 2026-12-08

## Context

The owner wants one chart code for every project (2026-12-08: "I wanted it to handle everything, the live data, the drawings and everything, so we have a single code"). The second host is artha-engine's trade review (its ADR-0052 and `docs/ui/trade-review.html`, accepted 2026-12-08): a traded option above its index, two stacked charts with hover, zoom and timeframe linked, on 1, 5 and 15-minute bars, on a screen exactly one view high, on a laptop and a phone.

Read against the code and docs on 2026-12-08 (branch `linked-grid`, 3678014), the stacked, linked grid is there ([ADR-0003](0003-linked-cells-and-an-opening-arrangement.md)), and three things that host needs are not:

1. **Intraday times.** A bar's time is a date as text, or a number where dates are hidden (`src/drawing/model.ts:1`). The axis and legends print dates or "Bar 12" (`src/format-values.ts:49`); [timeframes](../algorithms/timeframes.md) lists it as open: "Intraday timeframes need times with a clock part… Decide with the first host that has intraday bars." Artha is that host.
2. **Height.** A chart's height is worked out from its panes, and a stacked grid "keeps about the height one chart had" ([securities, grid and layouts](../algorithms/securities-grid-and-layouts.md), rules 7 and 10a). A host can't say "fill this box", so the charts can't share what is left of a screen.
3. **A phone.** "A container under 600 px shows the active cell only, and no grid button" (rule 12). The accepted phone screen shows both charts.

Also open since [the host contract](../algorithms/host-contract.md): bars updated in place (a live last bar) and events back to the host. Artha's live screens need both; the trade review, a closed day, needs neither.

## Options

**Intraday times**
1. **Times as epoch seconds (a number), with `timeLabels: 'clock'`**, already moved by the host into the zone the reader should see (10:50 IST is sent as the epoch second of 10:50 UTC), which is how Lightweight Charts takes intraday bars; the workbench prints them as they are and holds no zone. The axis shows clock times (and the date where a day turns); legends print "2 Dec 10:50". Numbers already compare as numbers, so rule 3 (an anchor's bar is the last at or before its time) holds as written, and a 5-minute drawing lands on its 15-minute bar.
2. **ISO text with a clock part** ("2026-12-02T10:50"). Compares as text like dates do; needs parsing for every axis label and a rule for zones in text.

**Height**
a. **`height: 'fill'` on the host**: the workbench takes its container's height and divides it among the cells' rows equally; inside a cell the panes share the cell's height in today's proportions. Without it, heights are worked out as today.
b. **A number of pixels from the host.** The host would have to measure and resize itself.

**Two charts under 600 px**
i. **A host's `opens` is honoured at any width when it names two stacked.** The two-side-by-side and four grids still fall back to the active cell; no grid button, as today.
ii. **Leave rule 12; the host creates two workbenches and links them itself.** The link is the workbench's own job; a host can't reach it.

## Decision

**1, a, i**, accepted 2026-12-08, built in that order, each with its spec changed first ([timeframes](../algorithms/timeframes.md), [host contract](../algorithms/host-contract.md), [securities, grid and layouts](../algorithms/securities-grid-and-layouts.md)) and its tests.

Then, as their own increments before Artha's live screens move over: bars updated in place, and events back to the host.

## Why

- Epoch seconds are what Lightweight Charts takes for intraday bars, and numeric compare keeps the anchor rule unchanged; text would need a parser and a zone rule for no gain.
- Only the workbench knows its rows and panes, so only it can divide a height it is given; a pixel number moves that sum to every host.
- Two stacked charts fit a phone's width as one does; the grids that don't fit keep rule 12.

## Consequences

- wyckoff-screener is untouched: dates as text, no `height`, wide containers.
- The host contract gains `timeLabels: 'clock'` and `height: 'fill'`.
- A filled workbench needs a container with a height. A container can get its height after `create` (a page still laying out), so none is refused: until it has one the charts are at their smallest (each row 120 px under its own height).
- `height: 'fill'` is a catalogue host's; a fixed host's single chart keeps its own height until one asks.

## Assumptions

- A10: linked hover and zoom behave the same on intraday times. Breaks if wrong: the two charts drift. Status: Held on the demo page, [assumptions.md#a10](../assumptions.md#a10)
- A11: an equal share per row suits charts with different panes. Breaks if wrong: one cramped price pane. Status: Unverified, [assumptions.md#a11](../assumptions.md#a11)

## Revisit when

- A host needs sessions or gaps drawn on the time axis (overnight, a lunch break).
