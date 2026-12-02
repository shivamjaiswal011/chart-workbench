import { describe, expect, it } from 'vitest';
import type { Timeframe } from '../host-contract';
import { chosenTimeframe } from './timeframe-choice';

const bar = { time: '2026-11-02', open: 1, high: 2, low: 1, close: 2, volume: 1 };
const frame = (id: string, bars = [bar]): Timeframe => ({ id, label: id, bars });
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
