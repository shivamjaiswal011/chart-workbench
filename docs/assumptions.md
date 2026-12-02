# Assumptions

Everything the design takes as true without evidence in the repo.

## A1
**Assumption.** Lightweight Charts v5's panes keep bars aligned across panes and carry one crosshair, and draw markers and step lines as v4.2.3 did.
**Breaks if wrong.** The engine layer goes back to one chart per pane with a range sync, as wyckoff-screener has today.
**Status.** Partly (2026-12-02, demo page in Chrome): price, volume and three panes share one time axis and one crosshair, bars line up across panes, and dots, arrows and stepped lines draw. Found on the way: pane heights set in pixels one pane at a time resize each other (576, 27, 27, 27, 99 for 340, 90, 110, 110, 110), so heights are set as stretch factors. Not yet compared side by side with the v4 chart on real data. **Test.** Increment 8: the Stocks chart on both, pane by pane.

## A2
**Assumption.** A registry of pure functions (anchors on screen in, shapes out) covers all eleven tools ([P4](00-principles.md#p4-a-tool-is-a-declaration-not-a-code-path)).
**Breaks if wrong.** Some tools get code paths of their own, and a new tool stops being a few lines.
**Status.** Partly (2026-12-02): the eleven are written as registry entries and tested; the text note's typing still needs one hook the others don't. **Test.** Increment 3: every tool placed, dragged and restyled on the demo page.

## A3
**Assumption.** The eleven tools are the ones the owner uses.
**Breaks if wrong.** A tool he reaches for is missing, or some are built and unused.
**Status.** Held (owner, 2026-12-02: "all the ones we decided, for now I only need those"). **Test.** Reopens if he reaches for a tool that isn't there.

## A4
**Assumption.** A drawing anchored to a time shows on the bar that holds that time on every timeframe, and that is where the reader expects it ([timeframes](algorithms/timeframes.md)).
**Breaks if wrong.** A trend line drawn on daily lows looks off the lows on the weekly chart, and the reader redraws it per timeframe.
**Status.** Unverified (2026-12-02). **Test.** Increment 4: draw a line across two daily pivots, switch to weekly and monthly, and have the owner say whether it reads right.

## A6
**Assumption.** A security's whole chart input (every timeframe, every indicator) loads fast enough that picking a stock in the chart feels like switching, not reloading ([ADR-0002](decisions/0002-securities-grid-and-saved-layouts.md)).
**Breaks if wrong.** Each pick dims the chart for seconds, and a four-chart layout takes four times that.
**Status.** Unverified (2026-12-02). **Test.** Increment 8: time `load` for a stock with a 20-year segment in wyckoff-screener; over 1 second, send timeframes or indicators on demand instead of whole.

## A7
**Assumption.** One active chart, marked by a border, with one top bar and tool rail acting on it, reads clearly in a 2 × 2 grid.
**Breaks if wrong.** The reader changes the wrong chart's timeframe or security.
**Status.** Unverified (2026-12-02). **Test.** Increment 7 on the demo page: the owner switches timeframe and security on each cell of a 2 × 2.

## A5
**Assumption.** `localStorage` is available in every host's frame, including a frame built from a string.
**Breaks if wrong.** Drawings last only until the next rerun.
**Status.** Held for the first host (2026-12-02): wyckoff-screener's `chart_drawings.js:320` has kept drawings this way since the drills were built. **Test.** Increment 6 in the dashboard.
