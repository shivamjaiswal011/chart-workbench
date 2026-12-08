# Securities, the grid and saved layouts

Status: accepted with [ADR-0002](../decisions/0002-securities-grid-and-saved-layouts.md) and its screen (owner, 2026-12-02). Rules 1 to 6 built 2026-12-02 (`src/security-cell.ts`, `src/securities/`, `src/ui/security-picker.ts`); the grid and saved layouts (rules 7 to 17) the same day (`src/workspace/`, `src/ui/grid-menu.ts`, `src/ui/layouts-menu.ts`). Linked charts and the opening arrangement (rules 18 to 23) accepted with [ADR-0003](../decisions/0003-linked-cells-and-an-opening-arrangement.md) (owner, 2026-12-04) and built the same day (`src/workspace/links.ts`, `src/engine/view-edges.ts`).

## Inputs
From a catalogue host ([host contract](host-contract.md)):
- `securities`: `[{ id, name, detail }]`. `name` is what the reader types and sees ("RELIANCE"); `detail` is optional words beside it ("Reliance Industries · Oil and gas").
- `load(securityId)`: a promise of that security's chart input (`timeframes`, `indicators`), or a rejection with a message.
- `startWith`: the security shown when nothing is remembered.
- `storageKey`.
- `opens`, optional: `{ grid, securities, links }`, the opening arrangement (rule 23). `securities` holds one id per cell of the grid; `links` is `{ timeframe, zoom }`, each true or false.

## Rules

**Picking a security**
1. The top bar's first button shows the active chart's security name. It opens a search field over the list; typing filters to the securities whose name or detail contains the text, names that start with it first, at most 50 shown. Enter takes the first; arrow keys move.
2. A pick calls `load`. Until it answers the cell keeps its old chart, dimmed, with "Loading RELIANCE…"; the first load, with no chart yet, shows the same words over room the height of the price pane, so the page doesn't jump when the chart lands. On an answer the cell shows the new security on the cell's current timeframe (the first one if the new security lacks it), with the cell's indicators that the new security also has. The reader's set is kept whole across securities: an indicator the new security lacks is skipped there and back on the next security that has it.
3. A rejection shows in the cell: "Couldn't load RELIANCE: <the message>. [Try again]", and the cell's old chart is gone (it is no longer what the button names).
4. An answer for a security the cell has since left is dropped.
5. Loaded inputs are kept for the life of the page, at most 8, the least recently shown dropped first; picking a kept one doesn't call `load`.
6. Drawings shown are the picked security's own: stored under `chart-workbench:drawings:<storageKey>:<securityId>`, so every cell showing one security shows the same drawings, and a change in one cell repaints the others.

**The grid**
7. Four grids: one chart; two side by side; two stacked; four (2 × 2). The grid button opens the four as pictures. It and the layouts button sit at the right end of the top bar, after the magnet (the wireframe drew them before undo: they belong to the whole workbench, the rest of the bar to the active chart). In the stacked and four grids each pane is shorter, so the grid keeps about the height one chart had.
8. One cell is active, marked by an `action` border; a click or a focus inside a cell makes it active. The top bar (security, timeframes, Indicators, undo, redo, magnet) and the tool rail are the active cell's own: each cell has its controls, and only the active cell's are shown. So a tool is armed on one cell: a click on another cell makes that cell active and places nothing there; the tool is armed again on it.
9. Growing the grid fills each new cell with the active cell's security, timeframe and indicators. Shrinking keeps the first cells in reading order, and the active cell if it would be dropped (it takes the last kept place).
10. Each cell has its own timeframe, indicators, zoom and undo history, except where rules 18 to 22 link them.
10a. **Cells in a row are the same height.** A row is as tall as its tallest chart (the one with the most panes); a chart with fewer panes gives the difference to its price pane, so no cell leaves empty space under its chart (owner, 2026-12-02, on a four-chart layout where a weekly chart with one pane sat beside a daily one with three). The heights are worked out from the panes each chart shows, not measured from the page, so a row also shrinks when its tallest chart loses a pane.
10b. **A host that gives the height** (`height: 'fill'`, [ADR-0004](../decisions/0004-a-host-with-intraday-bars-and-its-own-height.md), built 2026-12-08): the workbench is as tall as its container. After rule 10a, what is left of that height (or missing from it) is shared equally between the grid's rows, each chart giving it to, or taking it from, its price pane; a row never goes more than 120 px under its charts' own heights, and past that the workbench is cut off at its container's edge. The tool rail takes the charts' height, its tools scrolling when they don't fit, so it never holds the grid taller than its container. A height change resizes a drawn chart in place (rule 10a's too): redrawing it asked the engine for its view before the first fit was laid out, and the chart opened zoomed wrongly (seen 2026-12-08). It is measured on the frame after a chart is drawn and whenever the container is resized (`src/workspace/filled-height.ts`).
11. The crosshair's time shows as a vertical line on every cell that has a bar holding that time, and each cell's legends read that bar ([timeframes](timeframes.md), rule 3).
12. A container under 600 px shows the active cell only, and no grid button or saved-layouts button (the bar is the active chart's controls alone, scrolling sideways when they don't fit).
12a. **Except two stacked charts the host opened** (`opens.grid` is `stacked`, ADR-0004): both show at any width, since each is as wide as one chart. The top bar and the Draw button are still the active cell's. Under 600 px the grid's shared tool rail is hidden like a single chart's, and Draw opens it over the charts (found 2026-12-08: the rail stayed open and Draw did nothing in a catalogue host's narrow container).

**Saved layouts**
13. A layout is a name with the grid and, per cell, its security, timeframe and shown indicators. It holds no drawings and no zoom.
14. The layouts button shows the current layout's name, or "Unsaved". Its menu: each saved layout (a click switches to it), "Save" (overwrites the current one; disabled when unsaved or unchanged), "Save as…" (asks a name; an existing name asks "Replace <name>?" in place), and a delete button per row that asks in place.
15. Switching rebuilds every cell and loads its security by rules 2 to 5 (as does a change of grid; kept inputs make it quick, and each chart's zoom starts afresh). A security the host no longer lists leaves its cell saying so, under its picker. The first cell is active after a switch.
16. The security last shown is remembered with the timeframe and the indicators under `chart-workbench:view:<storageKey>`, and reopened if the host still lists it. Layouts and the last-shown state (so a reload returns to the same charts) are stored under `chart-workbench:layouts:<storageKey>`, with a version; an unreadable store is ignored and left in place, as drawings are.
17. Names are trimmed, 1 to 40 characters, unique without regard to case.

**Linked charts**
18. The grid button's menu holds, under the four grids, two switches: **Link timeframe** and **Link zoom**. Each is a toggle button, pressed when on. Both are off unless the host's `opens` turns them on; once the reader flips one, the workspace remembers it (rule 16) and the host's starting value no longer applies. Links belong to the workspace, not to a saved layout: switching layouts keeps them.
19. **Link timeframe**: when the reader picks a timeframe on a chart, every other chart switches to the timeframe with the same id, if it has one with bars; a chart without it keeps its own. A cell still loading opens on it. Turning the switch on brings the others to the active chart's timeframe.
20. **Link zoom**: when the reader zooms or scrolls a chart, every other chart shows the same view: its edges placed on its own bars. Turning the switch on brings the others to the active chart's view.
21. **An edge on another chart** is placed on the last bar at or before the edge's time, plus the edge's bars past it when both charts are on the same timeframe id (as a drawing's `barsPast`, [timeframes](timeframes.md), rule 5); on another timeframe the bars past count as 0. An edge beyond a chart's first or last bar is moved out by the leading chart's bars between that end and the edge's time, so each date stays where it is on the leading chart (A8); on another timeframe those bars aren't counted, and the edge goes on the end bar.
22. **Which chart leads**: a zoom or scroll is passed on only from the chart under the pointer (the cell the pointer last entered or turned the wheel over), as the crosshair is (rule 11), so a chart moved by another doesn't pass it back. A chart drawn afresh (on a new timeframe, or just loaded) with zoom linked takes the active chart's view, or, when it is the active chart, gives its view to the others; this waits for the engine's next frame, because the engine applies a fit there and until then reports the old view (seen 2026-12-04: aligning at once left the pair unaligned on opening).

**The opening arrangement**
23. A host's `opens` names the grid and each cell's security. It replaces the remembered grid and securities every time the workbench is created; each cell keeps the remembered timeframe and indicators of its place in the grid, and the remembered links when there are any (rule 18). A security `opens` names that the host doesn't list is a bad host (host contract, rule 4), as is a count of securities that isn't the grid's.

## Edge cases
- One security in the list: the button shows its name and doesn't open.
- An empty search result: "No security matches '<text>'."
- A loaded input that can't be drawn (a bar out of order) is shown as a failed load naming the field, with Try again.
- A security with no bars on any timeframe: "No bars for <name>." under the picker.
- `load` never answers: the cell stays loading; picking again (the same or another security) starts over, and rule 4 drops the old answer if it ever comes.
- The same security in two cells on different timeframes: one drawing list, each cell placing it by its own timeframe.
- A fixed host: none of this exists; the top bar is as accepted on 2026-12-02.
- One chart, with links on: nothing to follow; the switches stay as set for when the grid grows.
- Two cells on one security with zoom linked: each follows the other as any pair does.

## Tests
- Search: prefix matches before contained ones; the cap of 50; the empty result.
- A late answer is dropped (rule 4); a rejection replaces the chart with the message (rule 3); the ninth loaded security evicts the least recently shown (rule 5).
- Rows of equal height (rule 10a): the extra each chart takes for the charts' own heights, by grid; a cell with no chart is left out (`row-heights.test.ts`).
- Growing and shrinking the grid (rule 9), including an active fourth cell surviving a shrink to two (`src/workspace/workspace.test.ts`).
- The remembered workspace: as written, unreadable, a grid lacking its cells, a broken saved layout dropped.
- A layout round-trips through storage; a duplicate name differing only in case is a replace; a vanished security (rule 15).
- Edges (rule 21): a view's edges read from a logical range and placed on the same bars, on bars that start later (an edge before the first bar), and on another timeframe (bars past dropped) (`view-edges.test.ts`).
- Links (rules 18 to 20): remembered and read back, an old store without links reads as both off, and `opens` sets the grid and securities while the cells keep their timeframes (`workspace.test.ts`).
- The opening arrangement (rule 23): an unknown security and a wrong count are refused by name (`hostile-input.test.ts`).

## Assumptions
- A6: a security's whole input loads fast enough to switch by picking. Status: Unverified, [assumptions.md#a6](../assumptions.md#a6)
- A7: one active chart with shared controls reads clearly in a grid. Status: Unverified, [assumptions.md#a7](../assumptions.md#a7)
- A8: counting the leading chart's bars beyond a chart's ends keeps dates aligned. Status: Unverified, [assumptions.md#a8](../assumptions.md#a8)
- A9: the cell the pointer last entered or wheeled over is the one being moved. Status: Unverified, [assumptions.md#a9](../assumptions.md#a9)

## Open items
- An armed tool doesn't carry to another cell (rule 8).
- A change of grid or layout resets every chart's zoom and undo history (rule 15).
- Cells that follow each other's security (TradingView's symbol sync): not asked for ([ADR-0003](../decisions/0003-linked-cells-and-an-opening-arrangement.md)).
- Dragging the border between cells to resize them: cells are equal.
- Recently picked securities at the top of an empty search.
