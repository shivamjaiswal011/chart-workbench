# Product

## Who
A trader reading one stock's chart closely, at a desk on a laptop or a wide monitor, sometimes on a phone. They already know TradingView and expect its habits: wheel to zoom, drag to pan, a rail of tools on the left, intervals at the top. They come to the chart many times a day, each time with a question about one bar or one level.

The other reader is a developer putting the chart inside their own product. They want it to look like part of that product without restyling it by hand.

## The verb
**Read price against something**: a level they drew, a longer timeframe, or a reading the host computed.

## Vocabulary
Timeframe (not interval or resolution). Indicator. Drawing, and each tool by TradingView's name for it (trend line, horizontal ray, parallel channel). Pane. Bars, not candles, in text.

## Voice
- Plain, not chatty: a tool's hint is "Click two points; the line extends right".
- Exact, not padded: a value carries its unit or sign and nothing else.
- Quiet, not absent: when something can't show, it says why in a few words ("daily only").

## Constraints
- Any modern browser with `popover` and `light-dark()` (2024 on). Phone 390 px to desktop 1440 px and wider; the chart fills the width its host gives it.
- Up to a few thousand bars per timeframe and about twenty indicators; nothing live.
- WCAG 2.2 AA for the controls. The chart's canvas isn't readable by a screen reader; the legend's text is.
- Light and dark, decided by the host.

## Surfaces

| Surface | Mode | Density | Verb |
|---|---|---|---|
| The chart (top bar, tool rail, panes, legend) | Operate | Compact: the chart is the content, the controls are its margin | Read price against something |
| Indicators menu | Operate | Compact | Add or remove a reading |
| Drawing bar (shown while a drawing is selected) | Operate | Compact | Change or remove one drawing |
| Demo page (`demo/`) | Operate | Default | See every part working, for the developer |
