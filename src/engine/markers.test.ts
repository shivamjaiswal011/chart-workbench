import { describe, expect, it } from 'vitest';
import { engineMarkers } from './markers';
import { histogramOptions } from './series-options';

const DOTS = { kind: 'dots', colour: 'grey' } as const;

describe('a dot', () => {
  it('draws its label beside it on the chart', () => {
    const [marker] = engineMarkers(
      [{ time: '2026-11-02', side: 'below', text: 'Results', label: 'R' }],
      DOTS,
    );
    expect(marker?.text).toBe('R');
  });

  it('keeps its legend text off the chart when it has no label', () => {
    const [marker] = engineMarkers([{ time: '2026-11-02', side: 'below', text: 'Results' }], DOTS);
    expect(marker?.text).toBe('');
  });
});

describe('a histogram', () => {
  it('rises from its base when the host gives one', () => {
    expect(histogramOptions('number', 1).base).toBe(1);
  });

  it('rises from zero when the host gives none', () => {
    expect(histogramOptions('number').base).toBe(0);
  });
});
