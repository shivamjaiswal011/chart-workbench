# ADR-0005: Labelled levels and a shaded span

Status: proposed
Date: 2026-12-09

## Context

artha-engine's trade review (its ADR-0053, proposed with this one) marks a trade on two charts: the stop and the target, a line at the buy and one at the sell, and the bars the trade was held. The owner asked (2026-12-09) for "the stop loss and label". Read against the code on 2026-12-09 (branch `linked-grid`, `603b581`):

- A `guide` is a thin level across the pane, drawn as a line series at one value with no label (`src/engine/lightweight-draw.ts:138`, `src/host-contract.ts:90`).
- A `line` can be dashed (`src/engine/series-options.ts:110`), so a buy or a sell line from one time to another is a two-point dashed line: no change needed.
- A `strip` is a full-height bar per session in a pane of its own (`host-contract.md`, plot kinds); none can shade a span behind the candles.

## Options

**A level's label**
1. **`guide.label`, optional text, shown on the price scale beside the value** in the guide's colour (Lightweight Charts' series `title` with its last value shown). Nothing on the chart's face; the scale already carries the price.
2. **Text drawn at the level's right end on the chart.** Covers candles at the right edge, where the day's end is.

**A shaded span**
a. **A new plot kind `span`: `{ from, to, colour }`, a full-height shade over the bars from `from` to `to`, behind the candles**, on the price pane only. Drawn as a histogram on a scale of its own that shows nothing, so the price scale doesn't move.
b. **Let `strip` sit on the price pane.** A strip means "a colour per session with a key"; a span is one stretch with no key. One kind meaning two things.

## Decision

Option 1 and option a. `colour` names a token as every plot's does; the host maps a soft one (`--cw-span`, new) for the shade. A span outside the bars is clipped to them; `from` after `to` is a bad input (rule 4).

## Why

The label on the scale is read where prices are read and never covers a candle. A span of its own says what it is; a strip on the price pane would need a rule for its key that a span never uses.

## Consequences
- `host-contract.ts` gains `label?` on `GuidePlot` and `SpanPlot`; `validate-plots.ts` checks them; `host-contract.md` lists both.
- One token, `--cw-span`, in `src/styles` with a default; hosts may override it.
- The legend lists neither: they belong to their indicator's row.

## Assumptions
- A histogram on its own invisible scale shades behind the candles in every pane height without moving the price scale. Status: Unverified, settled by the demo page at 390 and 1440.

## Revisit when
A host needs a label on the chart's face, or a span on an indicator's pane.
