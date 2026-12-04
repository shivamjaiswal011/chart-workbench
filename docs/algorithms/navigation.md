# Navigation: moving around the chart

Status: draft for review. Built 2026-12-02 (`src/drawing/price-pan.ts`, the engine's price pane) and 2026-12-04 (rule 3a, `src/engine/price-wheel.ts`); the rest is the engine's own behaviour, listed so it is known.

## Rules
1. **Drag sideways** on any pane: the bars move in time. **Wheel** over the panes: zoom in time about the cursor. Both are the engine's.
2. **Drag up or down on the price pane**: the bars move in price, as in TradingView, so a drawing or a label that would sit under the next pane can be brought into view (owner, 2026-12-02: a measure drawn near the bottom had its words hidden by the volume pane, with no way to drag it up). The drag takes over the price scale once the pointer has moved 6 px vertically; from then the price pane no longer fits itself to the bars on screen.
3. **Drag on the price scale** (the numbers at the right): the price range stretches or squeezes. The engine's.
3a. **Wheel over the price pane's scale**: the price range stretches (wheel down) or squeezes (wheel up) about the price under the cursor, as in TradingView, and the scale is hand-set from then. A wheel over another pane's scale (volume, an indicator) does nothing. Neither zooms in time: the engine's default zooms time from anywhere on the chart, scale included (owner, 2026-12-04: "the price scaling up and down is not working and it merged with the canvas zoom"; on linked charts the stray zoom moved both charts).
4. **Double-click the price scale**: the price pane fits itself to the bars again. The engine's.
5. A press that starts on a drawing moves the drawing (drawings.md, rule 7), and a press while a tool is armed places an anchor: neither moves the chart.

## How rule 3a is done
A wheel listener on the chart's container, in the capture phase so it runs before the engine's own, takes a wheel whose pointer is right of the panes (over the scale column): it stops the event there, and over the price pane it sets the visible price range itself. Each pixel of wheel travel multiplies the range by e^0.002 (a mouse notch of 100 px, about 1.22×; a trackpad's small steps, smoothly); a delta given in lines counts 16 px a line. The price under the cursor keeps its place: `from' = p − (p − from)·k`, `to' = p + (to − p)·k`.

## How rule 2 is done
The engine moves the price on a vertical drag only when its scale is already hand-set. So when a drag starts with the scale still fitting itself, the workbench shifts the visible price range itself, by the pointer's vertical travel at the pane's prices per pixel, and marks the scale hand-set; in later drags the engine does it. The two never act in one drag: the engine decides at the press, when the scale was still fitting itself.

## Edge cases
- A drag that is mostly sideways with a few pixels of drift doesn't take over the price: the vertical travel must pass 6 px.
- The other panes (volume, indicators) always fit themselves; rule 2 is the price pane's only.
- A change of timeframe, indicators or grid redraws the chart, and the price pane fits itself again.

## Tests
`src/drawing/price-pan.test.ts`: the range shifted by a drag down and up; no shift under the threshold; a pane of no height shifts nothing.
`src/engine/price-wheel.test.ts`: wheel down stretches and wheel up squeezes, the price under the cursor staying put; a delta in lines counts as pixels; a wheel over the scale column is taken and one over the panes is left to the engine.

## Assumptions
None.

## Open items
- No button shows that the price is hand-set or resets it; the double-click on the scale is the only way back, and nothing on screen says so. A small "Auto" control at the scale's foot, as TradingView has, if the owner wants it.
- Touch: a vertical touch drag is the engine's, and moves the price only once the scale is hand-set.
