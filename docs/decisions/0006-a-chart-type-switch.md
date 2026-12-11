# ADR-0006: A chart-type switch: candles or volume-width boxes
Status: accepted 2026-12-11 (owner: "I agree with all the designs"); the width rule (widest on screen, or its own average) is question 4 of wyckoff-screener's mock-up docs/ui/app-history-ownership-volume.html
Date: 2026-12-11

## Context
The owner asked (wyckoff-screener, 2026-12-11) for a chart-type toggle on the daily chart, in this library so every host gets it. The aim is to see volume in the bar's shape: a wide bar that barely moved (effort without result), and a narrow bar that moved far (no demand or supply). Today volume sits in its own pane under the candles, and the eye has to join the two.

Lightweight Charts v5 places every bar in an equal slot by its index on the time scale; nothing in it spaces bars unevenly (`ITimeScaleApi` has one `barSpacing`). A custom series (`chart.addCustomSeries`, `typings.d.ts:1629`) draws what it likes inside each slot.

The host already has volume on every bar (`Bar.volume`, [host contract](../algorithms/host-contract.md)), so the switch needs nothing new from a host.

## Options
1. **Volume-width boxes in equal slots (CandleVolume).** A custom series draws each bar as a candle whose body is as wide as its volume against the widest bar in view (the widest fills its slot). The time axis, the crosshair, drawings and linked zoom stay as they are. It costs empty space beside thin bars, and it is not Arms' true equivolume, which spaces bars by volume.
2. **True equivolume: bars spaced by volume.** Each bar's x is its running total of volume. This needs our own time scale: the engine's crosshair, scrolling, drawings (anchored by bar time and index) and linked zoom all assume equal slots. It amounts to a second chart engine.
3. **Host-built volume bars as another timeframe.** A host builds bars that each hold a fixed amount of volume (wyckoff-screener's Volume views) and offers them as a timeframe. No library change, but it needs intraday data (9 stocks in wyckoff-screener) and drops the calendar.

## Decision
Proposed: option 1. A "Candles | Volume width" switch in the top bar after the timeframes, on every chart that has volume; it is remembered with the timeframe and follows a linked grid's timeframe link. Option 3 stays the host's own business, as it is today.

## Why
It reads the effort-against-result question at a glance on daily bars of every stock and every host, where option 3 needs intraday data. Option 2 would rebuild what the engine gives us (ADR-0001) for the same reading; the equal-slot loss is the price of keeping drawings and linking working.

## Consequences
- A new custom series in `src/engine`, drawn on the price pane in place of the candlestick series; the volume pane stays, so its numbers are still read there.
- Widths are scaled to the bars in view, so zooming out changes how wide a bar looks; the legend gives its volume against the widest in view.
- A mock-up, in the app's look and with real bars, comes before any build; the owner accepts it.

## Assumptions
- A custom series draws a few thousand bars smoothly at phone widths. Breaks if wrong: the switch lags on long histories. Unverified; test by a spike drawing 5 years of daily bars at 390 px wide.
- Width against the widest bar in view reads better than width against a fixed average. Breaks if wrong: one climax bar makes every other bar a sliver. Unverified; the mock-up shows both on the same chart.

## Revisit when
The engine gains uneven bar spacing, or a reader needs bars spaced by volume and not only shaped by it.
