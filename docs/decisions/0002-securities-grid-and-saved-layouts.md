# ADR-0002: Picking a security in the chart, a grid of charts, and saved layouts

Status: accepted (owner, 2026-12-02: the chart asks the host for a picked security's data; both a grid of charts and saved layouts; a drawing belongs to its security). The screen for it ([chart-surface.html](../ui/chart-surface.html), "Security, grid and saved layouts") was accepted the same day.
Date: 2026-12-02

## Context
After accepting the chart surface the owner asked for "layouts and security selection" (2026-12-02), and answered three questions: "layouts" means both TradingView senses (several charts side by side, and named setups to switch between); a picked security's data comes from the host on request; a drawing belongs to the security it was drawn on.

Until now a host handed the workbench one chart's whole input at `create` ([host contract](../algorithms/host-contract.md)), nothing was fetched, and the design had no loading or error state for data ([design system](../ui/design.md), "States"). The first host shows the chart in a frame built from a string, which can't call the Python that made it.

## Options

**How a host supplies a security**
1. **A list of securities and one function, `load(securityId)`, that returns a promise of that security's chart input.** The library stays ignorant of where data comes from (P1): a fetch, a cache, or a fixed table all fit behind one function.
2. **A URL template the library fetches.** Less for a host to write, and the library then owns HTTP, auth and errors for every host.
3. **An event to the host ("the reader picked X"), and the host re-creates the workbench.** Works for a host that reruns its page; a grid can't hold four securities that way.

**What the top bar acts on, in a grid**
- a. **One active chart; the top bar and the tool rail act on it** (TradingView's way). One set of controls however many charts.
- b. **Controls in every cell.** Nothing to learn about "active", and four copies of the bar eat a 2 × 2 grid.

**What a saved layout holds**
- i. **The grid, and each cell's security, timeframe and indicators.** Drawings stay with their security, so two layouts showing one stock show the same levels.
- ii. **Drawings too.** A level drawn in one layout would be missing in another, on the same stock.

## Decision
1, a, i, as specified in [securities, grid and saved layouts](../algorithms/securities-grid-and-layouts.md).

- A host is one of two kinds. A **fixed host** gives one chart's input and gets the chart accepted on 2026-12-02 unchanged: no picker, no grid, no saved layouts (a blind drill must not show a name, or let the reader leave the chart). A **catalogue host** gives `securities`, `load` and `startWith`, and gets all three.
- Grids: one chart, two side by side, two stacked, four (2 × 2). A container under 600 px shows the active chart only.
- The crosshair's time is shown on every cell of a grid.

## Why
- **1** keeps P1: the host still supplies every value, now on request. 3 can't serve a grid, and 2 puts each host's transport inside the library.
- **a** is what the reader knows from TradingView and keeps the chart area for charts.
- **i** follows from the owner's answer that a drawing belongs to the stock.

## Consequences
- The workbench now waits for data: each cell has a loading state and an error state with a retry, and a late answer for a security the reader has since left is dropped.
- Drawings are stored per security: `chart-workbench:drawings:<host key>:<security id>`.
- A catalogue host must serve data to the page. For wyckoff-screener that is a small local endpoint beside Streamlit, to be decided there with increment 8.
- P1's wording changes from "arrive in the input" to "come from the host", and the host contract gains the second kind of host.
- Two more increments, after the single chart is whole: the picker, then the grid and saved layouts.

## Assumptions
- A6: a security's whole chart input (three timeframes, every indicator) loads fast enough to switch stocks by picking. Status: Unverified, [assumptions.md#a6](../assumptions.md#a6)
- A7: one active chart with shared controls reads clearly in a 2 × 2 grid. Status: Unverified, [assumptions.md#a7](../assumptions.md#a7)

## Revisit when
- The owner wants cells to follow each other's security or timeframe (TradingView's sync switches): not built.
- A host needs layouts shared between browsers: they are in `localStorage` (P6).
