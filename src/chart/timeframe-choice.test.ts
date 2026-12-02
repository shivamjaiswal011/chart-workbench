import { describe, expect, it, vi } from 'vitest';
import type { Timeframe } from '../host-contract';
import { chosenTimeframe, timeframeMemory } from './timeframe-choice';

const bar = { time: '2026-11-02', open: 1, high: 2, low: 1, close: 2, volume: 1 };
const frame = (id: string, bars = [bar]): Timeframe => ({ id, label: id, bars });
const memoryStorage = (items = new Map<string, string>()) => ({
  items,
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
});

describe('the timeframe a chart opens on', () => {
  const frames = [frame('D'), frame('W'), frame('M')];

  it('is the remembered one when the host still sends it', () => {
    expect(chosenTimeframe(frames, 'W')?.id).toBe('W');
  });

  it('is the first when nothing is remembered, or the remembered one is gone', () => {
    expect(chosenTimeframe(frames, null)?.id).toBe('D');
    expect(chosenTimeframe(frames, '5m')?.id).toBe('D');
  });

  it('skips a timeframe with no bars, remembered or first', () => {
    const withEmpty = [frame('D', []), frame('W'), frame('M', [])];
    expect(chosenTimeframe(withEmpty, null)?.id).toBe('W');
    expect(chosenTimeframe(withEmpty, 'M')?.id).toBe('W');
  });

  it('is none when no timeframe has bars', () => {
    expect(chosenTimeframe([frame('D', [])], null)).toBeUndefined();
  });
});

describe("the reader's remembered timeframe", () => {
  it('comes back under the same host key, and not under another', () => {
    const storage = memoryStorage();
    timeframeMemory(storage, 'nifty50').write('W');
    expect(timeframeMemory(storage, 'nifty50').read()).toBe('W');
    expect(timeframeMemory(storage, 'reliance').read()).toBeNull();
  });

  it('is nothing with no key, no storage, or a stored value it cannot read', () => {
    const broken = memoryStorage(new Map([['chart-workbench:view:nifty50', '{not json']]));
    expect(timeframeMemory(memoryStorage(), undefined).read()).toBeNull();
    expect(timeframeMemory(null, 'nifty50').read()).toBeNull();
    expect(timeframeMemory(broken, 'nifty50').read()).toBeNull();
  });

  it('keeps going when the browser refuses to save', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(() => timeframeMemory(full, 'nifty50').write('W')).not.toThrow();
    warn.mockRestore();
  });
});
