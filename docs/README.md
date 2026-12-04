# Chart workbench: design pack

A candle chart with drawing tools, timeframe buttons and add-and-remove indicators, built on TradingView's Lightweight Charts v5. Any web page can host it; the first host is the wyckoff-screener dashboard.

## The one rule
**The library draws what a host hands it and remembers what the reader drew. It computes no reading of its own.** Every bar, indicator value and colour comes from the host; the only state the library owns is the reader's: drawings, the chosen timeframe and the chosen indicators.

## Reading order

| Doc | Status |
|---|---|
| [Principles](00-principles.md) | Draft for review |
| [ADR-0001: engine, packaging and scope](decisions/0001-engine-packaging-and-scope.md) | Accepted 2026-12-02 |
| [ADR-0002: securities, grid and saved layouts](decisions/0002-securities-grid-and-saved-layouts.md) | Accepted 2026-12-02 |
| [Product](ui/product.md) and [design system](ui/design.md) | Accepted 2026-12-02 |
| [The chart surface](ui/chart-surface.html) (wireframe, HTML) | Accepted 2026-12-02 |
| [Host contract](algorithms/host-contract.md) | Draft for review |
| [Drawings](algorithms/drawings.md) | Draft for review |
| [Timeframes](algorithms/timeframes.md) | Draft for review |
| [Indicators](algorithms/indicators.md) | Draft for review |
| [Navigation](algorithms/navigation.md) | Draft for review |
| [Securities, grid and saved layouts](algorithms/securities-grid-and-layouts.md) | Accepted 2026-12-02 |

## Increments
Each is looked at in Chrome on the demo page before the next starts.

| # | What | Status |
|---|---|---|
| 1 | Project, the drawing model and the eleven tools' geometry, tested without a browser | Built and reviewed 2026-12-02 (`clean-code-review`, `break-it`); nothing committed |
| 2 | The chart on v5: price, volume, panes, crosshair legend; demo page | Built 2026-12-02 for a fixed host (55 tests; looked at in Chrome at 1440 and 390 wide, light and dark, with the empty, bad-input and hidden-dates cases); reviewed the same day (`clean-code-review`, `break-it`, `ui-review`; 66 tests after the fixes); nothing committed |
| 3 | Drawing on the chart: tool rail, select, drag, restyle, lock, hide, delete, undo and redo, magnet | Built and reviewed 2026-12-02 (`clean-code-review`, `break-it`, `ui-review`; 84 tests after the fixes). Every tool placed in Chrome; touch not tried (no touch device). Nothing committed |
| 4 | Timeframe buttons; drawings carry across | Built 2026-12-02. Attacked in Chrome (a switch in the middle of placing and of dragging, twelve fast switches, a reload) and looked at in light and dark; the full `clean-code-review`, `break-it` and `ui-review` write-ups were not done for it |
| 4a | From the owner's first try (2026-12-02): the tools made to look and be named as TradingView's (measure as a box with price and time, trend line and ray, Fibonacci and position labels, a channel's midline), and a tooltip on every control | Built 2026-12-02 (94 tests); each tool placed and each tooltip case tried in Chrome, light and dark and on a 390 px container |
| 5 | Indicators menu, legend rows, several panes | Built 2026-12-02 (105 tests). Tried in Chrome on the demo page: ticking and unticking with the list staying open, search and its empty result, hide, show and remove from a legend row, the pane order kept, greyed rows with "daily only" on weekly, the zoom kept across a change, the set surviving a reload, a corrupted memory, nine fast ticks, everything removed, and a host with no indicators. The full `clean-code-review`, `break-it` and `ui-review` write-ups were not done for it; light mode and a narrow container not looked at |
| 6 | Security picker: search, load from the host, loading and error states, drawings per security | Built 2026-12-02 (119 tests). Tried in Chrome on the demo's made-up catalogue: search and its empty result, the arrows and Enter, the old chart dimmed while loading, a failed load with Try again, a late answer dropped, a kept security shown at once, drawings kept per security, the timeframe and indicators carried to the next security, the security remembered across a reload. The full `clean-code-review`, `break-it` and `ui-review` write-ups were not done for it; light mode and a narrow container not looked at |
| 7 | The grid (1, 2, 4 charts, one active) and saved layouts | Built 2026-12-02 (132 tests). Tried in Chrome on the demo's catalogue: four charts under one top bar and rail, a click making a chart active, a security and a timeframe changed in one chart alone, the cursor's date shown on every chart, a level drawn on one security showing in each chart of it, a shrink keeping the active chart, Save as with an empty name and a name differing only in case, Save enabled once changed, switching layouts, a reload restoring the charts and the layout, delete with its question, and one chart with no grid button on a 390 px container. The full `clean-code-review`, `break-it` and `ui-review` write-ups were not done for it; light mode not looked at |
| 8 | wyckoff-screener: vendor the built file, port `tv_chart.py` and its 14 call sites as fixed hosts, and a local data endpoint so the Stocks and Market charts are catalogue hosts | To build |

## Questions for the review
Answered 2026-12-02 (now in the docs' bodies): the layout is accepted, with the screens for the security picker, the grid and saved layouts; long and short are one Position tool, to be split if it doesn't serve; the eleven tools are the ones the owner needs for now ([A3](assumptions.md#a3)).

None open.

## Glossary
- **Host**: the page that creates a workbench and gives it its input (the wyckoff-screener dashboard's chart frame). A **fixed host** gives one chart; a **catalogue host** gives a list of securities and loads each on request.
- **Security**: one thing a chart can show, as the host lists it: an id, a name and optional detail. A stock, an index.
- **Chart input**: one security's timeframes and indicators.
- **Grid**: how many charts show at once and how they are arranged: one, two side by side, two stacked, or four. **Cell**: one chart in the grid. **Active cell**: the one the top bar and tool rail act on.
- **Saved layout**: a name with a grid and each cell's security, timeframe and indicators. No drawings.
- **Linked** (timeframe, zoom): a grid's charts that follow the one the reader changes. A linked timeframe is the same timeframe id on every chart that has it; a linked zoom is the same view.
- **View** (of a chart): the stretch of the time axis on screen, given by its two **edges**. An edge is a bar's time and how many bars past it the edge sits (fractional, negative before it), so another chart can place it on its own bars.
- **Opening arrangement**: the grid and each cell's security a catalogue host asks to open with (`opens`), in place of the remembered ones.
- **Timeframe**: one set of bars the host supplies under a label ("Daily", "Weekly"). The library never builds one from another.
- **Indicator**: a named thing the host supplies that can be added to or removed from the chart: dots or lines on the price, or a pane of its own.
- **Pane**: a strip of the chart with its own value scale, sharing the time axis: price, volume, and one per pane indicator.
- **Drawing**: a mark the reader made with a tool: its tool, its anchors and its style.
- **Anchor**: one point of a drawing, a time and a price. **Anchored by time**: placed on the bar that holds its time, so it carries across timeframes. **Anchored by position**: placed on the n-th bar, for charts whose times are hidden (a blind drill).
- **Tool**: a kind of drawing: its name, how many anchors it takes, and the rule from its anchors to shapes.
- **Shape**: what a tool's rule returns for the screen: a line, a box, a filled band or a piece of text.
- **Magnet**: a click within 8 px of a bar's high or low lands on it.
- **Tool rail**: the vertical strip of tool buttons at the chart's left.
- **Legend row**: the line at the top of a pane naming an indicator, with its value under the cursor and its hide and remove buttons.
- **Set** (of indicators): the indicators the reader has on a chart, in the order added, each shown or hidden.

## Open items index
- [Drawings](algorithms/drawings.md#open-items)
- [Timeframes](algorithms/timeframes.md#open-items)
- [Indicators](algorithms/indicators.md#open-items)
- [Navigation](algorithms/navigation.md#open-items)
- [Securities, grid and saved layouts](algorithms/securities-grid-and-layouts.md#open-items)
- [Host contract](algorithms/host-contract.md#open-items)
- [Design system](ui/design.md#open-items)
