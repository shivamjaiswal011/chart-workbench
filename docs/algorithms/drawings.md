# Drawings: the model, the eleven tools, and how one is placed, hit and edited

Status: draft for review. Built 2026-12-02 and tested without a browser (`src/drawing/`): the model, the eleven tools' shapes and rule 4, the hit test (rule 6), undo and redo (rule 8) and storage (rule 10). Built the same day on the chart (`src/drawing/drawing-layer.ts`, `pointer.ts`, `session.ts`, `paint.ts`, `src/ui/`): placing with a preview, the magnet, selecting, dragging a body or an anchor, restyling, lock, hide all, delete all, undo and redo by button and by key (rules 1 to 3, 5, 7 to 9). Reviewed the same day.

## Inputs
- **Anchor**: `{ time, price, barsPast }`. `time` is a bar's time as the host gave it (a date string, or a number on a chart with hidden dates). `price` is in the price pane's units. `barsPast` is 0, or the number of bars to the right of the last bar when the reader clicked in the empty space there.
- **Drawing**: `{ id, tool, timeframe, anchors, style, locked, hidden, text }`. `timeframe` is the id of the timeframe it was drawn on ([timeframes](timeframes.md), rule 5). `style` is `{ colour, width, dash }`: `colour` names a token (`drawing`, `series-blue`…), never a value, so a theme change recolours it; `width` is 1, 2 or 3 px; `dash` is solid, dashed or dotted. `text` is used by the text note only.
- **Screen point**: `{ x, y }` in CSS pixels inside the price pane, with the pane's `width` and `height`.

## The tools
Each looks and is named as TradingView's (owner, 2026-12-02, on first trying them: "the tools are not the same as TradingView", naming the measure). The first build's "trend line" extended to the right and its bounded line was "segment"; they are now TradingView's trend line and ray.

Each is one registry entry (P4): its anchor count and a pure function from its anchors as screen points to shapes.

| Tool | Anchors | Shapes |
|---|---|---|
| Trend line | 2 | A line between the two, as TradingView's |
| Ray | 2 | A line from the earlier anchor through the later one to the pane's right edge |
| Horizontal line | 1 | A line across the pane at the anchor's price, labelled with the price at the left |
| Horizontal ray | 1 | A line from the anchor to the right edge, labelled with the price |
| Vertical line | 1 | A line down the pane at the anchor's time |
| Rectangle | 2 | A box with the anchors as opposite corners, filled at the band opacity |
| Parallel channel | 3 | The line through anchors 1 and 2, a parallel line through anchor 3, a dashed line midway, and the band between them |
| Fibonacci retracement | 2 | A line at each of 0, 0.236, 0.382, 0.5, 0.618, 0.786 and 1 of the way from anchor 2's price back to anchor 1's, across the span between the two anchors, each labelled "0.618 (1,148.18)", with a dashed line joining the anchors |
| Position | 3 | Entry (anchor 1), stop (anchor 2's price) and target (anchor 3's price) between anchor 1's time and anchor 2's time: a loss band from entry to stop, a profit band from entry to target, and three labels: at the entry "Long" or "Short" with the reward to risk, at the target and at the stop each its price and its distance from the entry in percent. Long when the stop is below the entry. One tool for both sides (owner, 2026-12-02; two buttons if one doesn't serve) |
| Measure | 2 | As TradingView's: a box with the anchors as opposite corners, an arrow down its middle for the price move and one across its middle for the time, and two lines of words beside it (above for a rise, below for a fall): the price change with its percent of anchor 1's price, then the bars between and, where the bars have dates, the calendar days. In the up colour for a rise, the down colour for a fall |
| Text note | 1 | The drawing's text at the anchor |

## Rules
1. **Placing.** Choosing a tool arms it (choosing the armed tool again disarms it). Each click adds an anchor; the drawing is saved at the last one, selected, and the tool disarms. Until a tool has the anchors its shapes need, the preview is a plain dashed line between the points so far. While armed, a preview follows the cursor from the anchors so far. Escape disarms and drops the preview.
2. **Position's third anchor** isn't clicked: after the stop is clicked the target is set at twice the entry-to-stop distance on the other side of the entry, and is then dragged like any anchor.
3. **Text note**: after its click a text field opens at the anchor; Enter saves, as does clicking away with words typed; Escape or empty text drops the drawing. The field takes focus only after the placing click has finished: the browser gives the chart focus on that click, which would close the field at once (seen 2026-12-02).
4. **Refused**: a ray or a channel's first side with both anchors on one bar (it has no slope to extend); a trend line or measure whose two anchors are the same point; a Fibonacci whose anchors share a price; a rectangle or position with no width or no height. The click is ignored and the tool stays armed.
5. **Magnet**, when on: a click within 8 px of the hovered bar's high or low takes that price. On by default, as `chart_drawings.js:16`.
6. **Hit test.** A click with no tool armed selects the drawing with a shape within 6 px of it: the distance to a line's segment, zero inside a box or band, the distance to a text's box. The nearest wins; a tie goes to the one drawn last. Hidden drawings can't be hit.
7. **Editing.** A selected drawing shows a handle at each anchor. Dragging a handle moves that anchor; dragging the body moves every anchor by the same number of bars and the same price. A locked drawing can be selected and restyled, not moved or deleted.
8. **Delete** or Backspace removes the selected drawing. **Undo** and **redo** step through every change (place, move, restyle, lock, hide, delete), 50 steps deep.
9. **Hide all** stops painting and hit-testing every drawing without changing them.
10. **Storage** (a stored list is read through a check: an entry that isn't a whole drawing, because something else wrote into the list, is dropped with one warning, and the rest are kept; a page whose storage is closed to it, as a frame sandboxed from its origin, keeps drawings for the life of the page). **Where:** The whole list is saved as JSON under `chart-workbench:drawings:<host key>` (a catalogue host: `…:<host key>:<security id>`, so a drawing belongs to its security) after every change, with a `version` field. A stored list that fails to parse, or has an unknown version, is ignored (the chart opens with no drawings) and left in place.

## Edge cases
- An anchor whose time is no longer in the bars (a rolling window moved past it): the drawing isn't painted on that timeframe and isn't deleted.
- A shape wholly outside the pane isn't painted; one partly outside is clipped by the canvas.
- A vertical ray or channel side can't exist (rule 4), so a slope is always finite.
- A position's target dragged to the stop's side of the entry reads a negative reward to risk ("−0.5R"); it isn't refused, because the reader is mid-drag.
- A measure from a price of 0 shows the change with no percent.

## Tests
`src/drawing/*.test.ts`, each on screen points, no browser:
- every tool returns the shapes in the table for a known set of anchors (a trend line reaches the right edge; a channel's second line is parallel; Fibonacci's 0.5 line is midway);
- position reads long with reward to risk 2 at its default target, and short when the stop is above;
- a measure of 100 to 110 across 5 bars reads "+10.00 (+10.0%)" and "5 bars, 7 days";
- a stored list holding garbage beside a whole drawing reads as the whole drawing alone, and the scene still paints (`hostile-storage.test.ts`, from a break-it pass that crashed the painter);
- hit test: on a segment, 5 px off, 7 px off, inside a box, and a tie;
- refused placements (rule 4);
- undo then redo returns the same list; a stored list with a wrong version is ignored.

## Assumptions
- A2: the registry covers all eleven tools. Status: Partly, [assumptions.md#a2](../assumptions.md#a2)
- A3: these are the tools the owner uses. Status: Held, [assumptions.md#a3](../assumptions.md#a3)

## Open items
- wyckoff-screener's stored drawings (`wyckoff-drawings:<key>`: trend, level, measure) need a one-time conversion on load, specified with increment 6.
- Fibonacci's levels are fixed; a per-drawing choice of levels if the owner asks.
- A drawing on a pane other than price (a line on an oscillator): not asked for.
