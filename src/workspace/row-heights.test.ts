import { describe, expect, it } from 'vitest';
import { extraHeights } from './row-heights';

describe('cells in a row are the same height', () => {
  it('gives a shorter chart the difference from the tallest in its row', () => {
    expect(extraHeights([620, 400], 'side-by-side')).toEqual([0, 220]);
  });

  it('works row by row in a grid of four', () => {
    expect(extraHeights([620, 400, 500, 500], 'four')).toEqual([0, 220, 0, 0]);
  });

  it('leaves stacked charts and a single chart at their own heights', () => {
    expect(extraHeights([620, 400], 'stacked')).toEqual([0, 0]);
    expect(extraHeights([620], 'one')).toEqual([0]);
  });

  it('leaves out a cell with no chart, which neither sets the row nor is stretched', () => {
    expect(extraHeights([undefined, 400], 'side-by-side')).toEqual([0, 0]);
    expect(extraHeights([620, undefined, 400, 300], 'four')).toEqual([0, 0, 0, 100]);
  });
});
