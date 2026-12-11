# Decisions

One file per decision. Only the owner moves one to accepted.

## Template

```markdown
# ADR-NNNN: <title>
Status: proposed | accepted | superseded by ADR-XXXX
Date: YYYY-MM-DD
## Context
## Options
## Decision
## Why
## Consequences
## Assumptions
## Revisit when
```

## Index

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-engine-packaging-and-scope.md) | A TypeScript package on Lightweight Charts v5, shipped as one file, with our own drawing tools | accepted 2026-12-02 |
| [0002](0002-securities-grid-and-saved-layouts.md) | Picking a security in the chart, a grid of charts, and saved layouts | accepted 2026-12-02 |
| [0003](0003-linked-cells-and-an-opening-arrangement.md) | Linked timeframe and zoom across a grid's charts, and a host that names the charts to open with | accepted 2026-12-04 |
| [0004](0004-a-host-with-intraday-bars-and-its-own-height.md) | Intraday bars as epoch seconds with clock labels, a host that gives the height, two stacked charts on a phone | accepted 2026-12-08 |
| [0005](0005-labelled-levels-and-a-shaded-span.md) | A label on a guide, shown on the price scale, and a shaded span plot | accepted 2026-12-09 |
| [0006](0006-a-chart-type-switch.md) | A chart-type switch: candles or volume-width boxes | accepted 2026-12-11 |
| [0007](0007-a-timeframe-opens-on-its-latest-bars.md) | A timeframe opens on its latest `opensOn` bars | accepted 2026-12-11 |
