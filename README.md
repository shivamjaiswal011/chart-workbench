# Chart workbench

A candle chart with drawing tools, timeframe buttons and add-and-remove indicators, on TradingView's Lightweight Charts v5 (Apache 2.0). A host page gives it bars and indicators; it computes nothing itself. The design is in [`docs/`](docs/README.md); read that before changing code.

## Setup

Needs Node 24 and npm 11 (`node --version`, `npm --version`).

| | Install Node |
|---|---|
| macOS | `brew install node@24` |
| Linux | `curl -fsSL https://fnm.vercel.app/install \| bash`, then `fnm install 24` |
| Windows | `winget install OpenJS.NodeJS.LTS` |

Then, the same on all three:

```sh
npm ci
```

Dependencies are pinned exactly in `package.json` and `package-lock.json`. Add one with `npm install --save-exact <name>` (or `--save-dev --save-exact`).

## Commands

| Command | What it does |
|---|---|
| `npm test` | The unit tests (Vitest), once |
| `npm run check` | Types (`tsc`), lint (ESLint, with the function-size limits) and formatting (Prettier) |
| `npm run format` | Rewrites files to Prettier's format |
| `npm run build` | Writes `dist/chart-workbench.js` (one file, global `ChartWorkbench`) and `dist/chart-workbench.mjs` |
| `npm run demo` | Builds, then serves the repo at `http://127.0.0.1:8766`; open `/demo/` for the demo page (needs Python 3 for the server; on Windows use `py -m http.server 8766 --bind 127.0.0.1` after `npm run build`) |

No secrets: the project reads none.

## Using it in a host

```html
<div id="chart"></div>
<script src="chart-workbench.js"></script>
<script>
  ChartWorkbench.create(document.getElementById('chart'), { chart: { timeframes, indicators } });
</script>
```

What goes in `timeframes` and `indicators` is in [the host contract](docs/algorithms/host-contract.md); `demo/sample-host.js` is a working example. So far: the chart, its drawing tools, its timeframe buttons, its Indicators menu, and for a host that gives `securities`, `load` and `startWith` in place of `chart`, a security picker, a grid of one, two or four charts, and saved layouts (`sampleCatalogue` in the demo). What is left is the first host's port ([docs](docs/README.md#increments)). Light or dark follows the host page's `color-scheme`.
