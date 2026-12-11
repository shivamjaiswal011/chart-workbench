# Indicators: the menu, the set on the chart, and their legend rows

Status: draft for review. Built 2026-12-02 (`src/chart/indicator-set.ts`, `src/chart/view-memory.ts`, `src/ui/indicators-menu.ts`, the legend's buttons in `src/chart/legend-view.ts`).

## Inputs
- The host's indicators ([host contract](host-contract.md)): `id`, `name`, `family`, `placement`, `shownAtStart`, `plots` per timeframe, `unavailable` reasons per timeframe.
- The reader's **set**: an ordered list of `{ id, hidden }`, in the order the indicators were added.
- The chosen timeframe.

## Rules
1. **The set a chart opens with** is the remembered one, without any id the host no longer sends, plus every `shownAtStart` indicator the host had not offered when the set was saved, at the end; with nothing remembered, the host's `shownAtStart` indicators in the host's order (host contract, rule 2). A host's new indicator meant to be seen at once (wyckoff-screener's Results, 2026-12-11) is otherwise invisible to every reader with a saved set. A set saved before the offered ids were kept counts only its own ids as offered, so a `shownAtStart` indicator its reader had removed comes back once.
2. **The Indicators button** sits after the timeframes in the top bar; a host with no indicators has no button. It opens a list under itself: a search field, then the host's families as headings in the host's order, each indicator a row with a tick.
3. **Ticking a row** adds the indicator at the end of the set; unticking removes it. The list stays open, so several can be changed in one visit, and the tick keeps the keyboard's focus: only the ticks are updated, the rows aren't rebuilt.
4. **Search** keeps the rows whose name or family contains the text, whatever the case; a family with no row left loses its heading; nothing left reads "No indicator named '<text>'."
5. **An indicator with no plots on the chosen timeframe** can still be ticked. Its row in the list carries the host's reason from `unavailable` ("daily only"), or "Not on <timeframe label>" when the host gives none ([timeframes](timeframes.md), rule 7).
6. **What is drawn**: the set's indicators that aren't hidden and have plots on the timeframe. Those placed on the price paint in the host's order; each of the others gets a pane, in the order added (host contract, rule 3).
7. **Legend rows.** The price pane lists, under the bar's line, every indicator of the set that has no pane of its own right now: those placed on the price, then those with a pane that are hidden or have no plots on this timeframe. Each drawn pane carries its own indicator's row. A hidden indicator's row is greyed; one without plots is greyed with its reason.
8. **A row's buttons**: hide or show (not offered for an indicator without plots here, where there is nothing to hide), and remove. They are always visible, so a touch reaches them and nothing depends on hover.
9. **A change to the set keeps the view**: the bars on screen stay where they are; only a change of timeframe refits it.
10. **Memory.** The set is kept with the timeframe under `chart-workbench:view:<host key>`, version 1, with `offered`: every indicator id offered so far under that key (a catalogue's securities offer different ones, so it only grows); a stored set that isn't a list of `{ id, hidden }` is read as nothing remembered, and an `offered` that isn't a list of text as none kept. A workspace keeps the same two in each cell.

## Edge cases
- Removing the last indicator leaves price and volume; the menu is how they come back.
- A set whose indicators all lack plots on the timeframe draws no pane and lists them all, greyed, on the price.
- Two hosts under one key with different indicators: each drops the ids it doesn't know (rule 1), so the remembered set shrinks to what both send. Give each chart its own key.

## Tests
`src/chart/indicator-set.test.ts`, `view-memory.test.ts`:
- the opening set: remembered, remembered with a vanished id, `shownAtStart`;
- ticking adds at the end and unticking removes; hiding keeps the place;
- drawn order: price in the host's order, panes in the order added; a hidden one and one without plots are not drawn and carry their state and reason;
- search by name, by family, by case, and with nothing left;
- memory round-trips the timeframe and the set, and reads a malformed set as nothing.

## Assumptions
None beyond [A5](../assumptions.md#a5) (storage is there).

## Open items
- **Many greyed rows crowd the price pane** on a timeframe most of the set has no plots for (five on the demo's weekly chart). One line saying how many are off, opening to the list, if the owner finds it noisy.
- **Changing the set drops a drawing half placed and deselects the selected one**, because the chart is redrawn.
- **Volume has no hide button** (the wireframe drew one): its pane is always shown. Hiding it means renumbering the engine's panes; to do if the owner wants it.
- Reordering panes by dragging.
- Per-indicator settings (host contract, open items).
