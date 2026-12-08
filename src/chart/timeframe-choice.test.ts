import { describe, expect, it } from 'vitest';
import type { Timeframe } from '../host-contract';
import { chosenTimeframe } from './timeframe-choice';

const bar = { time: '2026-11-02', open: 1, high: 2, low: 1, close: 2, volume: 1 };
const frame = (id: string, bars = [bar]): Timeframe => ({ id, label: id, bars });
describe('the timeframe a chart opens on', () => {
  const frames = [frame('D'), frame('W'), frame('M')];

  it('is the remembered one when the host still sends it', () => {
    expect(chosenTimeframe({ timeframes: frames }, 'W')?.id).toBe('W');
  });

  it('is the one the host opens on when nothing is remembered, and the remembered one over it', () => {
    const input = { timeframes: frames, opensOn: 'W' };
    expect(chosenTimeframe(input, null)?.id).toBe('W');
    expect(chosenTimeframe(input, 'M')?.id).toBe('M');
  });

  it('is the first with bars when the host opens on one it sends no bars for, or does not send', () => {
    const empty = [frame('D'), frame('W', [])];
    expect(chosenTimeframe({ timeframes: empty, opensOn: 'W' }, null)?.id).toBe('D');
    expect(chosenTimeframe({ timeframes: empty, opensOn: 'Y' }, null)?.id).toBe('D');
  });

  it('is the first when nothing is remembered, or the remembered one is gone', () => {
    expect(chosenTimeframe({ timeframes: frames }, null)?.id).toBe('D');
    expect(chosenTimeframe({ timeframes: frames }, '5m')?.id).toBe('D');
  });

  it('skips a timeframe with no bars, remembered or first', () => {
    const withEmpty = [frame('D', []), frame('W'), frame('M', [])];
    expect(chosenTimeframe({ timeframes: withEmpty }, null)?.id).toBe('W');
    expect(chosenTimeframe({ timeframes: withEmpty }, 'M')?.id).toBe('W');
  });

  it('is none when no timeframe has bars', () => {
    expect(chosenTimeframe({ timeframes: [frame('D', [])] }, null)).toBeUndefined();
  });
});
