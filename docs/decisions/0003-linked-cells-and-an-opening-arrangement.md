# ADR-0003: Linked timeframe and zoom across a grid's charts, and a host that names the charts to open with

Status: accepted (owner, 2026-12-04: "go with recommendation and build", on the choice between linked charts in a grid and the Nifty as a candle pane under the sector chart)
Date: 2026-12-04

## Context
The owner wants to read a sector against the Nifty 50 on wyckoff-screener's Rotation page as two charts, one above the other, "linked: the timeframe, the zoom and all" (2026-12-04). Since ADR-0002 the grid shows two stacked charts and shares the crosshair between them ([securities, grid and saved layouts](../algorithms/securities-grid-and-layouts.md), rules 7 and 11), but each chart keeps its own timeframe and zoom (rule 10), and following each other's timeframe was listed as "not asked for" (that doc's open items; ADR-0002, Revisit when). This is the ask.

Two more gaps stand between the grid and that page:
- A catalogue host opens on one chart of `startWith` and then on whatever the reader last had (rule 16). A page that shows a fixed pair (the row the reader clicked, and the Nifty) can't say so.
- The first host's frame is built from a string and can't call back to Python (wyckoff-screener ADR-0028, set aside 2026-12-03), so its `load` can only answer from data already in the frame.

Read 2026-12-04: Lightweight Charts v5 reports a chart's visible range as a logical range (bar indices, fractional, past the ends when the reader scrolls into empty space) and sets one the same way (`src/engine/lightweight-engine.ts:249`-`:253` keeps one across a redraw). Two charts of different securities don't share bar indices: a sector built from its leaders starts later than the Nifty.

## Options

**What a linked zoom carries**
1. **The time at each edge of the view, plus how far past that bar it sits, with the leading chart's bar times.** Each chart finds its own bar for each edge's time, as a drawing's anchor does ([timeframes](../algorithms/timeframes.md), rules 3 to 5), and counts the leading chart's bars beyond its own ends. Works across different bar sets and timeframes; empty space past the last bar carries.
2. **The logical range as it is.** One line of code; wrong whenever the two charts' bars differ (index 100 is a different day on each).
3. **The vendor's time range.** Simple, but it covers bars only, so the room past the last bar is lost on every follower.

**How a linked chart knows the reader moved it**
a. **The chart under the pointer leads**: the cell the pointer last entered or turned the wheel over (built first with `:hover`, which didn't hold in Chrome; A9). A chart moved by another doesn't echo. A chart drawn afresh (a new timeframe) takes the active chart's view, or gives its own when it is the active one, on the engine's next frame.
b. **A guard flag around each programmatic move.** The vendor reports range changes after a frame, so the flag is down by the time the echo arrives; it would need timers.

**How a host names the opening charts**
i. **`opens`: a grid and the security of each cell**, with the links to start with. The page decides what is shown; the reader's timeframe, indicators and links per cell are still remembered.
ii. **A storage key per pair**, so memory itself reopens the pair. Drawings and layouts would then split by pair: the Nifty's lines on the Banks page wouldn't show on the IT page.

## Decision
**1, a, i.** Two switches, **Link timeframe** and **Link zoom**, in the grid button's menu under the four grids; both off unless the host's `opens` turns them on, and remembered with the workspace once the reader changes them. The crosshair stays linked always (rule 11). A catalogue host may give `opens: { grid, securities, links }`.

## Why
The owner's use is two different securities on one time axis, which only option 1 lines up. Option a reuses the rule the crosshair already follows and needs no timers. Option i keeps one drawing list per security across every pair (the Nifty's lines show beside every sector), which ii can't.

## Consequences
- The engine gains three things behind its interface (P2): the view's edges, setting them, and a listener for their change.
- The controller gains `showTimeframe(id)` and tells its cell when the reader picks a timeframe or a chart is drawn afresh.
- Links are remembered with the workspace, not in saved layouts: a layout switch keeps the reader's links.
- wyckoff-screener's Rotation page becomes a catalogue host whose `load` answers from the frame's own data (its ADR-0029).

## Open items
- Linking the security (TradingView's "symbol" sync): not asked for; the Rotation pair is two securities by design.

## Assumptions
- A8: counting the leading chart's bars beyond a chart's ends keeps dates aligned. Status: Held on Rotation, [assumptions.md#a8](../assumptions.md#a8)
- A9: the cell the pointer last entered or wheeled over is the one the reader is moving. Status: Partly, [assumptions.md#a9](../assumptions.md#a9)

## Revisit when
The owner wants the security linked, or links kept per saved layout.
