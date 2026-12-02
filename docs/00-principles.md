# Principles

## P1. The host supplies every value; the library computes none
**Rule.** Bars, timeframes, indicator values, dot words and colours come from the host: at `create`, or when the library asks for a picked security ([ADR-0002](decisions/0002-securities-grid-and-saved-layouts.md)). The library does no finance and no fetching of its own: no averages, no weekly bars built from daily ones.
**Why.** wyckoff-screener's week rule (a weekend budget session joins its week) lives in Python with tests. A second copy in the browser would drift from it.
**Alternative.** Built-in indicators and resampling, as TradingView has. Lost because the first host already computes all of it, and a second implementation of one rule is two rules.
**Cost.** A host with only daily bars gets no weekly button until it builds the bars itself.

## P2. Lightweight Charts stays behind one file
**Rule.** Only `src/engine/` imports `lightweight-charts`. Everything else speaks the library's own types (`Bar`, `Plot`, `Anchor`).
**Why.** v4 to v5 changed how every series and marker is made; in wyckoff-screener that reaches a 400-line page (`tv_chart.py:236`). Behind one file, the next major version is one file's port.
**Alternative.** Use the engine's types directly. Shorter today, and every engine upgrade touches everything.
**Cost.** A thin layer to write and keep.

## P3. A drawing is its anchors, never its pixels
**Rule.** A drawing stores a tool, anchors (time, price) and a style. Screen positions are worked out on every paint.
**Why.** Zoom, pan, a resize and a change of timeframe all move pixels; anchors survive all four, which is what lets a weekly level show on the daily chart.
**Alternative.** Store bar positions (as `chart_drawings.js` did first). Lost: a rolling window shifts every position, which is why that file already re-anchors by date.
**Cost.** A time that falls inside a weekly bar has to be mapped to it ([timeframes](algorithms/timeframes.md)).

## P4. A tool is a declaration, not a code path
**Rule.** A tool is one entry in the registry: its anchor count and a pure function from anchors on screen to shapes. Placing, selecting, dragging, hit-testing, painting and saving are written once for all tools.
**Why.** Eleven tools written one by one are eleven copies of click handling. The idea is KLineChart's overlay model.
**Alternative.** A class per tool (the Lightweight Charts plugin examples). More freedom per tool, and the shared behaviour is re-done in each.
**Cost.** A tool that needs behaviour the registry lacks (text entry) forces the registry to grow.

## P5. The look comes from the host's tokens
**Rule.** Every colour, size and radius is a CSS custom property in `src/tokens.css`, with defaults; a host overrides them on the container. The library has no brand.
**Why.** It sits inside other products (a Streamlit dashboard on Tracktions' tokens today). A chart with its own palette would look pasted in.
**Alternative.** A theme object passed in JavaScript. Lost: CSS variables already cascade, follow light and dark, and need no API.
**Cost.** Canvas code can't read CSS directly, so the engine layer reads the computed values once per theme change.

## P6. The reader's state stays in the browser, under the host's key
**Rule.** Drawings (per security), the timeframe, the indicator set, the grid and saved layouts are kept in `localStorage` under a key the host names. No key: nothing is kept past the page.
**Why.** As wyckoff-screener today: drawings are a reading aid, and a server store is a feature no host has asked for.
**Alternative.** Hand every change to the host to store. Left as an open item until a host needs it.
**Cost.** A cleared cache loses the drawings.
