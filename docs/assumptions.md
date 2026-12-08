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

## A8
**Assumption.** When linked charts hold different sessions, moving an edge beyond a chart's first or last bar by the leading chart's bars out there keeps each date at the same place on both charts ([securities, grid and saved layouts](algorithms/securities-grid-and-layouts.md), rule 21). Sessions missing inside a chart's history still shift the dates after them by those sessions.
**Breaks if wrong.** The shorter chart's bars sit under different dates than the longer one's, and a reader compares the wrong sessions.
**Status.** Held on Rotation (2026-12-04, Chrome, Financial Services against the Nifty 50, 1Y): month labels within a few pixels on Daily and Weekly after a wheel zoom on either chart; the crosshair showed 27 Jul on both at one x. The first draft placed such an edge on the end bar, which would shift every date by the sessions beyond it; it was replaced before it was tested on its own. **Test.** As run; repeat at 10Y, where histories differ most.

## A9
**Assumption.** The cell the pointer last entered or turned the wheel over is the one the reader is zooming or scrolling, so only its moves are passed on (rule 22).
**Breaks if wrong.** A move made from the keyboard isn't passed on; a chart's own redraw is passed on while the pointer rests on it (harmless: the same view).
**Status.** Partly (2026-12-04, Chrome): the first build asked `:hover`, which was false on the chart under the pointer during a wheel (logged), so nothing was passed on; tracking `pointerenter` and `wheel` on each cell passed a wheel on either chart to the other. A drag wasn't checked: the automated drag didn't pan the chart at all. **Test.** The owner drags each chart of the pair by hand.

## A10
**Assumption.** The crosshair and view links of ADR-0003, built on daily bars, behave the same on intraday bars whose times are epoch seconds ([ADR-0004](decisions/0004-a-host-with-intraday-bars-and-its-own-height.md)).
**Breaks if wrong.** The hover or zoom drifts between two linked intraday charts.
**Status.** Held (2026-12-08, Chrome, `demo/intraday.html`, 1440 wide, 5-minute bars): the crosshair showed 12:30 on both charts at one x, and both showed the same span after a timeframe switch. A wheel zoom and a drag weren't checked there. **Test.** The first real host (artha-engine's trade review).

## A11
**Assumption.** Sharing a filled height equally between two rows is what a reader wants when one chart has more panes than the other (rule 10b).
**Breaks if wrong.** The chart with more panes has a cramped price pane beside a roomy one.
**Status.** Unverified: the first host's charts have the same panes. **Test.** The first host that shows an indicator pane under one of two stacked charts.
