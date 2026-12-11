# Host contract: what a host gives the workbench

Status: draft for review. Built 2026-12-02 for a fixed host on any of its timeframes (`src/host-contract.ts`, `src/validate-chart-input.ts`, `src/workbench.ts`): the chart input, every plot kind, rule 4, and indicators marked `shownAtStart`. A catalogue host is built with [securities](securities-grid-and-layouts.md) (`src/security-cell.ts`, `src/validate-host.ts`); its grid and saved layouts are not.

## Inputs
`ChartWorkbench.create(container, host)`. A host is one of two kinds ([ADR-0002](../decisions/0002-securities-grid-and-saved-layouts.md)):

- a **fixed host** gives `chart` (one chart input, below) and gets one chart with no security picker, grid or saved layouts;
- a **catalogue host** gives `securities`, `load` and `startWith` ([securities, grid and saved layouts](securities-grid-and-layouts.md#inputs)), and `load` answers with a chart input.

Both give `anchorBy`, `timeLabels` and `storageKey`. A **chart input** is `timeframes` and `indicators`:

| Field | Shape | Meaning |
|---|---|---|
| `timeframes` | `[{ id, label, shortLabel, bars, opensOn }]` | At least one. `opensOn` is optional: how many of the latest bars the chart opens on, every bar when left out ([ADR-0007](../decisions/0007-a-timeframe-opens-on-its-latest-bars.md)). `shortLabel` is optional: what the timeframe's button shows ("D") in place of its label. A bar is `{ time, open, high, low, close, volume, volumeParts, volumeWidth }`; `volumeParts` is optional, `[{ value, label }]` drawn inside the volume bar (wyckoff-screener's delivered shares); `volumeWidth` is optional, the share of its slot (above 0, at most 1) the bar's box fills when the reader picks Volume width. The switch shows only on a timeframe whose every bar carries it ([ADR-0006](../decisions/0006-a-chart-type-switch.md)) |
| `opensOn` | a timeframe id, optional | The timeframe shown when the reader has none remembered ([timeframes](timeframes.md), rule 1) |
| `indicators` | `[{ id, name, description, family, placement, shownAtStart, plots, pricePlots, unavailable }]` | `placement` is `price` or `pane`. `plots` maps a timeframe id to that timeframe's plots; `unavailable` maps a timeframe id to the reason it has none. `description` is optional words shown when the pointer rests on the indicator's legend row or its row in the menu. `pricePlots`, optional, maps a timeframe id to plots drawn on the price while the indicator is shown: a pane reading's dots and lines on the bars it reads (the first host's seller lines beside its put-call pane) |
| `anchorBy` | `time` or `position` | [Timeframes](timeframes.md), rules 3 and 6 |
| `timeLabels` | `dates`, `barNumbers` or `clock` | `barNumbers` shows "Bar 12" on the axis and in the legend, for a chart that hides its dates; `clock` is for intraday bars, whose times are epoch seconds in the reader's zone ([timeframes](timeframes.md), edge cases) |
| `storageKey` | text, optional | Where the reader's state is kept (P6) |
| `height` | `fill`, optional, catalogue host only | The workbench is as tall as its container and the grid's rows share that height ([securities, grid and saved layouts](securities-grid-and-layouts.md), rule 10b) |
| `opens` | `{ grid, securities, links }`, optional, catalogue host only | The grid and each cell's security to open with, and the links to start with ([securities, grid and saved layouts](securities-grid-and-layouts.md), rules 18 to 23) |

A **plot** is one of:

| Kind | Fields | Drawn as |
|---|---|---|
| `line` | `name`, `colour`, `points`, `stepped`, `dashed`, `quiet`, `format` | A line; `stepped` holds each value flat until the next; `quiet` draws it without reading it out in the legend (a reference band) |
| `histogram` | `name`, `points` (each with its own `colour`), optional `base` | Bars from zero, or from `base` when given (a ratio's 1: bars rise above it and fall below it) |
| `strip` | `points` (each with a `colour`), `key` | A full-height bar per session in its colour, with a key from colour to words (an OI quadrant) |
| `dots` | `marks`: `[{ time, side, colour, text, label }]` | A dot above, below or on a bar, whose text shows in the legend under the cursor; an optional short `label` ("R") is drawn beside the dot on the chart |
| `arrows` | `marks`: `[{ time, side, text }]` | An arrow with its text on the chart (a drill's cutoff) |
| `guide` | `value`, `colour`, optional `label` | A thin level across the pane, not read out; a `label` names it on the price scale beside its value, in its colour ([ADR-0005](../decisions/0005-labelled-levels-and-a-shaded-span.md)) |
| `span` | `from`, `to` (bar times, both included), `colour` | The bars from `from` to `to` shaded behind the candles at `--cw-band-opacity`, on a scale of its own that shows nothing; price pane only; not read out (ADR-0005) |

A point is `{ time, value }`, or `{ time }` alone for a gap. `colour` is a token name or any CSS colour; `format` is `number` (printed in full: a price is never shortened), `percent` (a ratio, signed) or `compact` (a large count, "8.20M").

## Rules
1. **Every plot's points carry the times of their timeframe's bars**, so the engine can line them up. A time that isn't a bar's is dropped, with one console warning per plot.
2. **Indicators shown at start** are those marked `shownAtStart`, unless the reader's remembered set exists under the storage key, which then wins. An id in the remembered set that the host no longer sends is forgotten.
2a. **No volume, no volume pane** (built 2026-12-08, for artha-engine's index charts): a timeframe none of whose bars has a volume above 0 is drawn without the volume pane and its legend row; indicator panes then sit straight under the price. `volume` stays a required number: such a host sends 0.
3. **Order**: price indicators paint in the host's order; panes stack under volume in the order the reader added them.
4. **A bad input** throws at `create`, naming the field: no timeframes; a bar that is missing, missing a field, or not after the one before it; two timeframes or two indicators with one id; an indicator without `plots`; a plot of an unknown kind; a plot's points out of time order or sharing a time; a guide's `label` that isn't text; a span without a time at `from` or `to`, or whose `to` is before its `from`; a pane indicator whose plots on a timeframe hold no line, histogram or strip (its dots would have nothing to sit on, and its pane no scale); a host of neither kind or both; an `opens` whose grid is unknown, whose securities aren't one listed id per cell, or whose links aren't true or false. Nothing is drawn half-way. A bad chart input from `load` is shown in its cell as a failed load, with the field's name.
5. `create` returns `{ destroy, showIndicator }`. A host that needs to change the input destroys and creates again. `showIndicator(id)` puts an indicator on the chart as if the reader had ticked it, or shows it if hidden: for a control outside the chart (the first host's state chips). A catalogue host's workbench ignores it.

## Edge cases
- No indicators: no Indicators button.
- An indicator with plots for no timeframe: listed, greyed, with its reason on each.
- A workbench created in a hidden container (no width, as a host's phone layout hides a pane it has already filled) fits each chart to its bars the first time the container gets a width; otherwise the bars stay crushed against one edge (artha-engine's review, 2026-12-09).

## Tests
- Each rule-4 case throws with the field's name (`src/validate-chart-input.test.ts`, `src/hostile-input.test.ts`: the cases a break-it pass found crashing or drawing a blank chart, 2026-12-02).
- A point at a time with no bar is dropped with one warning (rule 1).
- A remembered set with a vanished id opens the chart without it and rewrites the set.

## Assumptions
- A5: `localStorage` works in every host's frame. Status: Held for the first host, [assumptions.md#a5](../assumptions.md#a5)

## Open items
- Events back to the host (the timeframe changed, a drawing was made), for a host that wants to store the reader's state itself (P6). Not built until a host asks.
- Updating bars in place (a live last bar). No host has live data.
- A fixed host's storage key names one chart; a catalogue host's is joined with the security's id for drawings ([securities](securities-grid-and-layouts.md), rule 6).
- Per-indicator settings (a length for an average): the host owns every value (P1), so a setting would be a request back to the host. Not asked for.
