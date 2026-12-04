# Chart workbench design system

Status: accepted (owner, 2026-12-02: the direction and the chart surface, [chart-surface.html](chart-surface.html)).

## Overview
The workbench is a guest. It has no palette, typeface or brand of its own: every value is a token a host overrides (P5), with defaults that look plain and correct. Its layout is the one its reader already knows from TradingView, because the owner asked for that and because a chart's controls should need no learning. It has **no signature element**: a signature belongs to the product it sits in.

Derived from the product ([product.md](product.md)):
- **Mechanism.** It shows price bars with what the reader draws and what the host computed, on one time axis.
- **Domain.** A level, a pivot, a leg, a session, a week's bar, a stop, a target.
- **The rut**, avoided: the dark terminal with neon green and red and a glow on the last price. And its opposite, the pastel card with a sparkline.
- **Rejected defaults.** A dark theme whatever the host uses; TradingView's own blue and its teal and red bars; a monospace face for numbers (tabular numerals in the host's face instead).

## Colors
Tokens are in `src/tokens.css`, each with a light and a dark value on one line. A host sets any of them on the container. Light or dark is the host's choice: the workbench sets no `color-scheme` of its own and follows the one it inherits (a host that sets none gets light). The chart reads its colours when it is created, so a host that switches theme re-creates the workbench.

| Token | For |
|---|---|
| `--cw-canvas` | The chart's background and the menus' |
| `--cw-chrome` | The top bar and the tool rail |
| `--cw-ink` | Text in controls and legends |
| `--cw-ink-muted` | Axis labels, a greyed indicator, hints |
| `--cw-line` | Grid lines and the borders between panes |
| `--cw-line-strong` | A control's border (3:1) and the crosshair |
| `--cw-action` | The armed tool, the chosen timeframe, focus, a selected drawing's handles. Not for bars or series |
| `--cw-action-subtle` | The fill behind the armed tool and the chosen timeframe |
| `--cw-up`, `--cw-down` | A bar's direction, a measure's sign, a position's profit and loss bands. A measure and a position carry a second cue (a sign, the words "Long" or "Short"). Bars are filled in both directions and told apart by colour alone: the market's convention, kept by the owner (2026-12-02) over hollow up bars; the legend's open and close say the direction in numbers |
| `--cw-drawing` | A drawing's default colour |
| `--cw-series-blue`, `-orange`, `-aqua`, `-yellow`, `-magenta`, `-green`, `-violet`, `-red` | Eight series hues a drawing or a host's plot can name; the defaults are the dataviz reference palette's, validated for both themes |
| `--cw-legend-backing` | Behind each legend row and each drawing's label: the canvas at part opacity, so words crossing the bars stay readable |
| `--cw-band-opacity` | The fill of a rectangle, a channel and a position's bands |
| `--cw-volume-opacity` | Volume bars behind their parts |

## Typography
One family, `--cw-font` (default: the system sans; a host names its own). Two sizes: `--cw-text` for controls and legends, `--cw-text-small` for axis labels and hints. Weight 600 for the value under the cursor, 400 for its label. Tabular numerals everywhere a number shows.

## Layout
One surface, described below. Breakpoints are the container's width, not the viewport's (container queries): `--cw-narrow` is 600 px.

## Elevation
One strategy: borders. A menu and the drawing bar are `--cw-canvas` with a `--cw-line-strong` border and no shadow, so they read the same in light and dark and inside any host.

## Shapes
`--cw-radius` for controls and menus. Icons are the library's own set in `src/icons.ts`: 16 px, 1.5 px stroke, `currentColor`, one per tool, drawn as the shape the tool makes.

## Components

| Component | Reads | States |
|---|---|---|
| Bar button (timeframe, Indicators, undo, redo, magnet) | `--cw-control-height`, ink, line-strong, action | Hover, focus-visible, pressed, chosen, disabled |
| Rail button (a tool) | `--cw-rail-width`, ink, action, action-subtle | Hover, focus-visible, armed, disabled (hidden drawings) |
| Legend row | ink, ink-muted, the plot's colour | Shown, hidden (greyed, its eye pressed), unavailable (greyed, with the reason, no eye). Its buttons are always visible ([indicators](../algorithms/indicators.md), rule 8) |
| Indicators menu | canvas, line-strong | Empty search ("No indicator named …"), a family with none added, an unavailable row |
| Drawing bar | canvas, line-strong, the series tokens | Locked (move and delete disabled, restyle allowed) |
| Security button and its search list | ink, ink-muted, action-subtle (the highlighted row) | Empty result, one security (doesn't open), loading |
| Grid menu | line-strong, action | The current grid chosen; Link timeframe and Link zoom pressed or not |
| Layouts menu | ink, line-strong | Unsaved, unchanged (Save disabled), a row asking "Delete?" or "Replace?" in place |
| Cell | line, action (the active cell's border) | Active, loading, load failed |
| Tooltip | canvas, ink, ink-muted, line-strong | Shown beside a rail button and under any other after the pointer rests on it or it takes keyboard focus: the control's name, and for a tool how it is used. Not shown on touch, where the name is the button's accessible name |
| Text field (a note's text, the menus' search, a layout's name) | 16 px text on phones | Empty, focused |

## Motion
None. A chart that animates its panes moves the thing being read.

## The chart surface

**Reference study.** From what these products show publicly; I did not open them in a browser for this draft, so it is from memory and the owner's own use is the check.

| Product | Tools | Timeframe | Indicators | A selected drawing |
|---|---|---|---|---|
| TradingView | Vertical rail at the left, grouped, one button per group | Buttons at the left of the top bar | A button in the top bar opens a searchable list; each added one is a legend row with hide, settings, remove | A floating bar: colour, width, style, lock, delete |
| Zerodha Kite (ChartIQ) | Rail at the left, collapsible | A dropdown in the top bar | "Studies" dropdown; legend rows with remove | A bar docked under the top bar |
| Koyfin | No rail: a "Draw" menu in the top bar | Buttons in the top bar | A side panel listing what is on the chart | Inline handles, settings in the side panel |

They agree on timeframe at the top left, indicators opened from the top bar, and legend rows that own hide and remove. They split on where tools live (rail or menu) and where a selected drawing's controls go. **We take** TradingView's rail and floating bar, as the owner asked for its drawing tools by name; on a narrow container the rail becomes Koyfin's "Draw" menu, since a 40 px rail is a tenth of a phone. **We leave** grouped tool buttons (eleven tools fit one rail), per-indicator settings (P1) and the side panel.

**The questions the reader brings, in order:** where is price now against my level; what did this bar do (the legend under the cursor); what does it look like on the longer timeframe; what was the reading there (an indicator's value at that bar).

**Focal point:** the price pane. Everything else is its margin.

**The wireframes, at desktop and phone width, are [chart-surface.html](chart-surface.html)**: open it in a browser. What follows says what each part holds and why; the page shows where it sits.

- **With a catalogue host** the top bar starts with the security button, and ends, before undo, with the grid button and the layouts button ([securities, grid and saved layouts](../algorithms/securities-grid-and-layouts.md)). On a narrow container the grid button is gone and the layouts button is an icon.
- **Top bar**, left to right: the timeframes (the chosen one filled with `action-subtle`), Indicators, then at the right undo, redo and the magnet switch. One row; on a narrow container the labels drop to icons and the magnet moves into the Draw menu.
- **Tool rail**, top to bottom: trend line, ray, horizontal line, horizontal ray, vertical line, rectangle, parallel channel, Fibonacci retracement, position, measure, text note; then, apart at the bottom, hide all drawings and delete all (which asks in place: "Delete 7 drawings? [Delete] [Keep]").
- **Legend**: the price pane's first line is the bar under the cursor (the time, the price at the cursor, then open, high, low, close); under it one row per price indicator. Each pane's first line is its legend row with the values under the cursor. A dot's words show on its indicator's legend row while the cursor is on its bar. With no cursor on the chart, every row reads the latest bar.
- **Drawing bar**: appears centred at the top of the price pane while a drawing is selected: nine colour swatches, three widths, three dashes, lock, delete. It never covers the legend's first line.
- **Indicators menu**: a popover under its button: a search field, then the host's families as headings with a checkbox row per indicator. An indicator the chosen timeframe lacks is greyed with its reason.
- **Touch**: every button is 44 px on a coarse pointer, 28 px on a fine one (`--cw-control-height`). A legend row's buttons show on hover with a fine pointer and always on touch. Drawing on touch: tap to place each anchor, as with a mouse.
- **Keyboard**: every control is a `button` in tab order; Escape disarms a tool or closes a menu; Delete removes the selected drawing; Ctrl or ⌘ Z and Shift Z undo and redo.

**States**
- **Empty** (a timeframe with no bars): "No bars for Weekly." in the price pane; the other timeframes stay usable.
- **No indicators from the host**: no Indicators button.
- **Sparse**: one bar draws as one bar, left-aligned by the engine; no drawings is the normal state and shows nothing.
- **Dense**: a legend row too long for its pane is cut with an ellipsis and its full text is its `title`; more panes than fit make the chart taller (the host's frame scrolls), each pane keeping at least `--cw-pane-min-height`.
- **Error** (a bad input): `create` throws for the developer; the container shows "The chart couldn't be drawn: <the field>." so a reader isn't left with a blank box.
- **Loading** (a catalogue host, after a pick): the cell keeps its old chart dimmed under "Loading RELIANCE…"; no spinner over the bars, no layout shift when the answer lands.
- **Load failed**: "Couldn't load RELIANCE: <the message>. [Try again]" in the cell; the other cells are untouched.
- **Offline, stale**: none. Nothing is live.

**New tokens this surface needs:** all of the above; this is the first surface.

## Do / Don't
None yet.

## Open items
- **No keyboard way to read a bar** (UI review, 2026-12-02): the crosshair follows a pointer only. The chart takes focus since increment 3 (Escape, Delete, undo and redo act on it), but arrow keys moving the crosshair bar by bar aren't built.
- **No keyboard way to place or move a drawing**: tools are armed by keyboard, anchors only by pointer.
- **The Draw grid on a narrow container shows icons only**; the wireframe showed a word under each. Each button has its name as a tooltip and for a screen reader.
- Legend rows for an indicator with nothing to read at the cursor ("Reversal days" off its dots, an arrows-only indicator) show a bare name; they gain their hide and remove buttons in increment 5.
- The reference study is from memory, not from the pages. Open TradingView's public chart at 390 and 1440 before increment 3 and correct the table.
- Pane heights are fixed per pane; dragging the border between panes (the engine supports it) if the owner wants it.
