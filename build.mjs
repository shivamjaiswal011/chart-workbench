// Writes the two outputs of ADR-0001: one file with everything for a page that can only take
// a script (global ChartWorkbench), and an ES module for a host with a bundler.
import { build } from 'esbuild';

const shared = {
  entryPoints: ['src/index.ts'],
  bundle: true,
  minify: true,
  sourcemap: true,
  loader: { '.css': 'text' },
  // Lightweight Charts is Apache 2.0: its notice stays in the built file.
  legalComments: 'inline',
  target: 'es2022',
};

await build({ ...shared, format: 'iife', globalName: 'ChartWorkbench', outfile: 'dist/chart-workbench.js' });
await build({ ...shared, format: 'esm', outfile: 'dist/chart-workbench.mjs' });
