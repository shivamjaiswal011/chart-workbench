import { describe, expect, it } from 'vitest';
import { rowShare, SHRINK_LIMIT } from './filled-height';

describe('rows sharing a height the host gives', () => {
  it('gives each of two stacked rows half of what is free', () => {
    expect(rowShare(0, 100, 'stacked')).toBe(50);
    expect(rowShare(0, 100, 'four')).toBe(50);
  });

  it('gives a single row all of it', () => {
    expect(rowShare(0, 100, 'one')).toBe(100);
    expect(rowShare(0, 100, 'side-by-side')).toBe(100);
  });

  it('adds to the share the rows already have', () => {
    expect(rowShare(50, 40, 'stacked')).toBe(70);
  });

  it('takes height back when the container is too short', () => {
    expect(rowShare(50, -80, 'stacked')).toBe(10);
    expect(rowShare(0, -80, 'stacked')).toBe(-40);
  });

  it('never shrinks a row past the limit', () => {
    expect(rowShare(0, -1000, 'stacked')).toBe(-SHRINK_LIMIT);
    expect(rowShare(-SHRINK_LIMIT, -10, 'stacked')).toBe(-SHRINK_LIMIT);
  });

  it('leaves the share alone for a pixel that cannot be split', () => {
    expect(rowShare(50, 1, 'stacked')).toBe(50);
    expect(rowShare(50, -1, 'stacked')).toBe(50);
  });
});
