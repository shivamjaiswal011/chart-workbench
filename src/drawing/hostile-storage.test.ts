import { describe, expect, it, vi } from 'vitest';
import { drawingStore, STORED_VERSION, type KeyValueStorage } from './drawing-store';
import { DEFAULT_STYLE, type Drawing } from './model';
import { scene, type PaneGeometry, type SceneAxis } from './scene';

const KEY = 'chart-workbench:drawings:demo';
const AXIS: SceneAxis = { times: ['2026-11-02', '2026-11-03'], anchorBy: 'time', timeframe: 'D' };
const PANE: PaneGeometry = {
  width: 400,
  height: 300,
  yOfPrice: (price) => 300 - price,
  xOfBar: (bar) => bar * 10,
};
const WHOLE: Drawing = {
  id: 'a',
  tool: 'horizontal-line',
  timeframe: 'D',
  anchors: [{ time: '2026-11-02', price: 100, barsPast: 0 }],
  style: DEFAULT_STYLE,
  locked: false,
  hidden: false,
  text: '',
};

function storedAs(drawings: unknown[]): KeyValueStorage {
  const stored = JSON.stringify({ version: STORED_VERSION, drawings });
  return { getItem: (key) => (key === KEY ? stored : null), setItem: () => {} };
}

function readQuietly(drawings: unknown[]): Drawing[] {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const read = drawingStore(storedAs(drawings), 'demo').read();
  warn.mockRestore();
  return read;
}

describe('a stored list that something else wrote into', () => {
  it('keeps the whole drawings and drops the broken ones, so the chart still paints', () => {
    const broken = [{ garbage: true }, null, 7, { ...WHOLE, id: 'no-anchors', anchors: undefined }];
    const read = readQuietly([WHOLE, ...broken]);
    expect(read).toEqual([WHOLE]);
    expect(() => scene(read, AXIS, PANE)).not.toThrow();
  });

  it('drops a drawing whose anchor has no price or whose style is not one the painter knows', () => {
    const noPrice = {
      ...WHOLE,
      id: 'b',
      anchors: [{ time: '2026-11-02', price: null, barsPast: 0 }],
    };
    const oddStyle = { ...WHOLE, id: 'c', style: { colour: 'drawing', width: 40, dash: 'wavy' } };
    expect(readQuietly([noPrice, oddStyle])).toEqual([]);
  });

  it("keeps a drawing of a tool this version doesn't know: not painted, not lost", () => {
    const fromTheFuture = { ...WHOLE, id: 'd', tool: 'gann-fan' };
    expect(readQuietly([fromTheFuture])).toEqual([fromTheFuture]);
    expect(scene([fromTheFuture], AXIS, PANE)).toEqual([]);
  });

  it('says once how many it dropped', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    drawingStore(storedAs([WHOLE, {}, {}]), 'demo').read();
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain('2');
    warn.mockRestore();
  });
});
