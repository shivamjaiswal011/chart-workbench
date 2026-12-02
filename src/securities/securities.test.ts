import { describe, expect, it, vi } from 'vitest';
import type { ChartInput, Security } from '../host-contract';
import { KEPT_INPUTS, SecurityLoads } from './security-loads';
import { matchCount, matchingSecurities, MOST_SHOWN } from './security-search';

const security = (name: string, detail?: string): Security => ({ id: name, name, detail });
const LIST = [
  security('JIOFIN', 'Jio Financial · Reliance group'),
  security('RELAXO', 'Relaxo Footwears'),
  security('TCS', 'Tata Consultancy Services'),
  security('RELIANCE', 'Reliance Industries'),
];
const namesOf = (found: Security[]) => found.map((each) => each.name);
const inputFor = (id: string) =>
  ({ timeframes: [{ id, label: id, bars: [] }], indicators: [] }) as ChartInput;

describe('searching the securities', () => {
  it("puts names that start with the text first, each group in the host's order", () => {
    expect(namesOf(matchingSecurities(LIST, 'rel'))).toEqual(['RELAXO', 'RELIANCE', 'JIOFIN']);
  });

  it('finds text in the detail, whatever the case', () => {
    expect(namesOf(matchingSecurities(LIST, 'CONSULT'))).toEqual(['TCS']);
  });

  it('shows everything for an empty search, and nothing for a search that matches none', () => {
    expect(matchingSecurities(LIST, '  ')).toHaveLength(4);
    expect(matchingSecurities(LIST, 'zzz')).toEqual([]);
  });

  it('shows at most fifty and still counts them all', () => {
    const many = Array.from({ length: 120 }, (_, index) => security(`STOCK${index}`));
    expect(matchingSecurities(many, 'stock')).toHaveLength(MOST_SHOWN);
    expect(matchCount(many, 'stock')).toBe(120);
  });
});

describe("a cell's requests for securities", () => {
  it('loads a security and answers with its input', async () => {
    const loads = new SecurityLoads(async (id) => inputFor(id));
    expect(await loads.request('TCS')).toEqual({ status: 'loaded', input: inputFor('TCS') });
  });

  it('drops the answer for a security the reader has since left', async () => {
    const answers = new Map<string, (input: ChartInput) => void>();
    const loads = new SecurityLoads((id) => new Promise((resolve) => answers.set(id, resolve)));
    const first = loads.request('TCS');
    const second = loads.request('RELIANCE');
    answers.get('RELIANCE')?.(inputFor('RELIANCE'));
    answers.get('TCS')?.(inputFor('TCS'));
    expect(await first).toEqual({ status: 'stale' });
    expect((await second).status).toBe('loaded');
  });

  it("answers a rejection with the host's message, and asks the host again next time", async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('the data service did not answer'))
      .mockResolvedValue(inputFor('TCS'));
    const loads = new SecurityLoads(load);
    expect(await loads.request('TCS')).toEqual({
      status: 'failed',
      message: 'the data service did not answer',
    });
    expect((await loads.request('TCS')).status).toBe('loaded');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('answers from what it kept without asking the host again', async () => {
    const load = vi.fn(async (id: string) => inputFor(id));
    const loads = new SecurityLoads(load);
    await loads.request('TCS');
    await loads.request('TCS');
    expect(load).toHaveBeenCalledOnce();
  });

  it('keeps eight inputs, dropping the least recently shown first', async () => {
    const load = vi.fn(async (id: string) => inputFor(id));
    const loads = new SecurityLoads(load);
    for (let index = 0; index < KEPT_INPUTS; index++) await loads.request(`S${index}`);
    await loads.request('S0');
    await loads.request('NINTH');
    load.mockClear();
    await loads.request('S0');
    expect(load).not.toHaveBeenCalled();
    await loads.request('S1');
    expect(load).toHaveBeenCalledWith('S1');
  });
});
