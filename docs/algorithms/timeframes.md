# Timeframes: switching bars in the chart, and where a drawing sits on each

Status: draft for review. Built 2026-12-02 (`src/chart/timeframe-choice.ts`, `src/chart-stage.ts`, `src/ui/timeframe-bar.ts`, `src/drawing/anchor-position.ts`): rules 1 to 6. Rule 7 is built with [indicators](indicators.md).

## Inputs
- The host's timeframes, in the order to show them: `{ id, label, bars }` (P1: the library builds none of them). Bars are in time order with unique times.
- The host's `anchorBy`: `time` (the default) or `position`.
- A drawing's anchors ([drawings](drawings.md#inputs)).

## Rules
1. **The buttons** list the timeframes, each showing its `shortLabel` ("D") where the host gives one, else its label, with the label as its name. One is always chosen: the one remembered under the host's key (`chart-workbench:view:<host key>`) if the host still sends it with bars, else the host's `opensOn` if it has bars (built 2026-12-08: an intraday host opens on 5 minutes, not on its first button), else the first that has bars. A timeframe with no bars has a disabled button; if none has bars the chart says so and draws nothing.
2. **A switch** drops a drawing half placed or half dragged, replaces the bars of the price and volume panes, redraws each shown indicator from its plots for that timeframe, and fits the view to the new bars. Zoom doesn't carry over: a bar range on one timeframe means nothing on another.
3. **An anchor's bar, by time**: the last bar whose time is at or before the anchor's time. On the timeframe the drawing was made on, that is its own bar; on a longer one, the week or month that holds it. Its position on the axis is that bar's index plus `barsPast`.
4. **An anchor before the first bar** has no bar: the drawing isn't painted on that timeframe.
5. **`barsPast`** is kept only on the timeframe the drawing was made on; on any other it counts as 0, because five daily bars past the end aren't five weekly ones.
6. **By position** (a host that hides dates): an anchor's bar is the n-th bar, n stored in `time`. Drawings then belong to one timeframe, and the host gives each timeframe its own storage key.
7. **An indicator with no plots for the chosen timeframe** stays in the menu and the legend, greyed, with the host's reason ("daily only"); its pane closes until a timeframe that has it is chosen.

## Edge cases
- One timeframe: no buttons are shown.
- Times as dates compare as text (`YYYY-MM-DD` sorts in date order); numeric times compare as numbers. A host must not mix the two across its timeframes.
- **Intraday bars** ([ADR-0004](../decisions/0004-a-host-with-intraday-bars-and-its-own-height.md), built 2026-12-08): a host with `timeLabels: 'clock'` sends each bar's time as epoch seconds, moved into the zone the reader should see. The axis shows clock times, with the date where a day turns; legends read "2 Dec 2026 10:50". Rule 3 holds as written: a 5-minute anchor at 10:50 sits on the 15-minute bar that starts at 10:45.

## Tests
- The chosen timeframe: remembered, first, skipping one with no bars, none; the memory under its key, with no key, with no storage, unreadable (`timeframe-choice.test.ts`).
- A daily anchor on a Wednesday lands on its week's bar (dated Monday) and its month's bar.
- An anchor dated before the first bar has no position.
- An anchor past the end keeps `barsPast` on its own timeframe and loses it on another.
- By position, anchor 12 is bar 12 whatever the times are.

## Assumptions
- A4: showing a daily drawing on the bar that holds its time is what the reader expects on weekly and monthly. Status: Unverified, [assumptions.md#a4](../assumptions.md#a4)

## Open items
- A clock host whose bars carry text times isn't refused: its legends print the text as it is. Refuse it at `create` if a host ever does this.
