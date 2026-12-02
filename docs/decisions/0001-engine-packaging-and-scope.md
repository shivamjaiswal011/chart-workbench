# ADR-0001: A TypeScript package on Lightweight Charts v5, shipped as one file, with our own drawing tools

Status: accepted (owner, 2026-12-02, as wyckoff-screener's ADR-0027: its own project, v5, our own eleven tools, timeframes switched in the chart, several indicator panes)
Date: 2026-12-02

## Context
The reasons and the options weighed are in wyckoff-screener's `docs/decisions/0027-chart-library.md`. This record holds what that decision means inside this project, and the choices it left open.

Measured 2026-12-02: `lightweight-charts` is 5.3.0 on npm; Node here is 24.19.0, npm 11.17.0. The first host shows the chart in a frame built from a string (`st.iframe`), so it can't import modules from a server: it needs one script file it can paste in.

## Options

**How it ships**
1. **One built file that includes Lightweight Charts and the styles**, exposing `ChartWorkbench.create`, plus an ES module build for hosts with a bundler. One file suits the frame; the module suits Tracktions.
2. **ES module only**, the engine a peer dependency. Smaller, and the first host can't load it.

**Toolchain**
- a. **TypeScript, esbuild to bundle, Vitest for tests.** Three dev dependencies, no config beyond a script.
- b. **Vite library mode.** A dev server for the demo page, and more moving parts than a two-output bundle needs.

**View layer**
- i. **Plain DOM and native elements** (`button`, `popover`, `dialog`). Nothing to ship, no host conflicts.
- ii. **A framework (React, Lit).** Easier menus, and every host carries it.

## Decision
1, a, i.

## Why
The first host can only take one file, and the second likely has a bundler, so both outputs are needed and esbuild writes both. The UI is a toolbar, a rail and two menus: the platform's own elements cover it, and a library that goes "anywhere" can't bring a framework with it.

## Consequences
- `npm run build` writes `dist/chart-workbench.js` (one file, global `ChartWorkbench`) and `dist/chart-workbench.mjs`.
- A demo page (`demo/index.html`) with made-up bars is the place every increment is looked at.
- Logic that needs no browser (anchors, tool geometry, hit tests, storage, the menu's state) is tested in Vitest; what needs the engine is checked on the demo page in Chrome.
- Lightweight Charts' licence (Apache 2.0) asks for its attribution to stay: the built file keeps the notice and the chart keeps the TradingView mark.

## Assumptions
- A1: v5's panes keep bars aligned and carry one crosshair. Status: Unverified, [assumptions.md#a1](../assumptions.md#a1)
- A2: a registry of pure functions covers all eleven tools. Status: Unverified, [assumptions.md#a2](../assumptions.md#a2)

## Revisit when
- A menu needs more than native elements give (a tree of settings per indicator): weigh ii again.
- A host can't use `localStorage` (P6).
