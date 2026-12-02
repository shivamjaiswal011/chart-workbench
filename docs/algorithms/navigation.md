# Navigation: moving around the chart

Status: draft for review. Built 2026-12-02 (`src/drawing/price-pan.ts`, the engine's price pane); the rest is the engine's own behaviour, listed so it is known.

## Rules
1. **Drag sideways** on any pane: the bars move in time. **Wheel**: zoom in time about the cursor. Both are the engine's.
2. **Drag up or down on the price pane**: the bars move in price, as in TradingView, so a drawing or a label that would sit under the next pane can be brought into view (owner, 2026-12-02: a measure drawn near the bottom had its words hidden by the volume pane, with no way to drag it up). The drag takes over the price scale once the pointer has moved 6 px vertically; from then the price pane no longer fits itself to the bars on screen.
3. **Drag on the price scale** (the numbers at the right): the price range stretches or squeezes. The engine's.
4. **Double-click the price scale**: the price pane fits itself to the bars again. The engine's.
5. A press that starts on a drawing moves the drawing (drawings.md, rule 7), and a press while a tool is armed places an anchor: neither moves the chart.

## How rule 2 is done
The engine moves the price on a vertical drag only when its scale is already hand-set. So when a drag starts with the scale still fitting itself, the workbench shifts the visible price range itself, by the pointer's vertical travel at the pane's prices per pixel, and marks the scale hand-set; in later drags the engine does it. The two never act in one drag: the engine decides at the press, when the scale was still fitting itself.

## Edge cases
- A drag that is mostly sideways with a few pixels of drift doesn't take over the price: the vertical travel must pass 6 px.
- The other panes (volume, indicators) always fit themselves; rule 2 is the price pane's only.
- A change of timeframe, indicators or grid redraws the chart, and the price pane fits itself again.

## Tests
`src/drawing/price-pan.test.ts`: the range shifted by a drag down and up; no shift under the threshold; a pane of no height shifts nothing.

## Assumptions
None.

## Open items
- No button shows that the price is hand-set or resets it; the double-click on the scale is the only way back, and nothing on screen says so. A small "Auto" control at the scale's foot, as TradingView has, if the owner wants it.
- Touch: a vertical touch drag is the engine's, and moves the price only once the scale is hand-set.
