import { describe, expect, it, vi } from 'vitest';
import { workspaceMemory, type Workspace } from './workspace-memory';
import {
  differsFrom,
  findLayout,
  nameProblem,
  onGrid,
  opened,
  withCell,
  withoutLayout,
  withSaved,
  type Arrangement,
  type CellView,
} from './workspace-state';

const cell = (security: string, timeframe: string | null = 'D'): CellView => ({
  security,
  timeframe,
  indicators: null,
  offered: null,
  shape: null,
});
const one: Arrangement = { grid: 'one', cells: [cell('RELIANCE')], active: 0 };
const securitiesOf = (arrangement: Arrangement) => arrangement.cells.map((each) => each.security);

describe('changing the grid', () => {
  it("fills each new cell with the active cell's view", () => {
    const four = onGrid(one, 'four');
    expect(securitiesOf(four)).toEqual(['RELIANCE', 'RELIANCE', 'RELIANCE', 'RELIANCE']);
    expect(four.active).toBe(0);
  });

  it('keeps the first cells when it shrinks', () => {
    const four: Arrangement = {
      grid: 'four',
      cells: ['A', 'B', 'C', 'D'].map((id) => cell(id)),
      active: 1,
    };
    const two = onGrid(four, 'side-by-side');
    expect(securitiesOf(two)).toEqual(['A', 'B']);
    expect(two.active).toBe(1);
  });

  it('keeps an active cell that would be dropped, in the last kept place', () => {
    const four: Arrangement = {
      grid: 'four',
      cells: ['A', 'B', 'C', 'D'].map((id) => cell(id)),
      active: 3,
    };
    const two = onGrid(four, 'stacked');
    expect(securitiesOf(two)).toEqual(['A', 'D']);
    expect(two.active).toBe(1);
    expect(securitiesOf(onGrid(four, 'one'))).toEqual(['D']);
  });

  it("changes one cell's view and no other", () => {
    const two = onGrid(one, 'side-by-side');
    expect(withCell(two, 1, { security: 'TCS', timeframe: 'W' }).cells).toEqual([
      cell('RELIANCE'),
      cell('TCS', 'W'),
    ]);
  });
});

describe('saved layouts', () => {
  const two = withCell(onGrid(one, 'side-by-side'), 1, { security: 'TCS' });

  it('saves under a trimmed name and finds it whatever the case', () => {
    const layouts = withSaved([], '  Wyckoff daily ', two);
    expect(layouts[0]?.name).toBe('Wyckoff daily');
    expect(findLayout(layouts, 'WYCKOFF DAILY')?.cells).toEqual(two.cells);
  });

  it('replaces a layout whose name differs only in case, in its place', () => {
    const layouts = withSaved(
      withSaved(withSaved([], 'A', one), 'Ownership', one),
      'ownership',
      two,
    );
    expect(layouts.map((layout) => [layout.name, layout.grid])).toEqual([
      ['A', 'one'],
      ['ownership', 'side-by-side'],
    ]);
  });

  it('removes a layout by name', () => {
    expect(withoutLayout(withSaved([], 'A', one), 'a')).toEqual([]);
  });

  it('refuses an empty name and one over forty characters', () => {
    expect(nameProblem('   ')).toBe('Give the layout a name.');
    expect(nameProblem('x'.repeat(41))).toContain('40');
    expect(nameProblem('Wyckoff daily')).toBeNull();
  });

  it('differs from its layout once the grid or a cell changes, and not when only the active cell does', () => {
    const [layout] = withSaved([], 'A', two);
    expect(differsFrom({ ...two, active: 1 }, layout!)).toBe(false);
    expect(differsFrom(withCell(two, 0, { timeframe: 'W' }), layout!)).toBe(true);
    expect(differsFrom(onGrid(two, 'four'), layout!)).toBe(true);
  });
});

describe("a workbench's remembered layouts", () => {
  const KEY = 'chart-workbench:layouts:stocks';
  const memoryStorage = (items = new Map<string, string>()) => ({
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  const workspace: Workspace = {
    arrangement: { ...onGrid(one, 'side-by-side'), active: 1 },
    layouts: withSaved([], 'A', one),
    current: 'A',
    links: { timeframe: true, zoom: false },
  };

  it('comes back as it was written', () => {
    const storage = memoryStorage();
    workspaceMemory(storage, 'stocks').write(workspace);
    expect(workspaceMemory(storage, 'stocks').read()).toEqual(workspace);
  });

  it('reads a store written before links as links never set', () => {
    const stored = { version: 1, arrangement: { grid: 'one', cells: [cell('A')] }, layouts: [] };
    const storage = memoryStorage(new Map([[KEY, JSON.stringify(stored)]]));
    expect(workspaceMemory(storage, 'stocks').read()?.links).toBeNull();
  });

  it('is nothing when unreadable, of another version, or with a grid that lacks its cells', () => {
    const lacking = { version: 1, arrangement: { grid: 'four', cells: [cell('A')] }, layouts: [] };
    for (const stored of [
      '{not json',
      'null',
      JSON.stringify({ version: 2 }),
      JSON.stringify(lacking),
    ]) {
      expect(workspaceMemory(memoryStorage(new Map([[KEY, stored]])), 'stocks').read()).toBeNull();
    }
  });

  it('drops a broken saved layout and keeps the rest, with the active cell brought inside the grid', () => {
    const stored = {
      version: 1,
      arrangement: { grid: 'one', cells: [cell('A')] },
      active: 9,
      layouts: [{ name: 'bad' }, ...workspace.layouts],
    };
    const read = workspaceMemory(
      memoryStorage(new Map([[KEY, JSON.stringify(stored)]])),
      'stocks',
    ).read();
    expect(read?.layouts.map((layout) => layout.name)).toEqual(['A']);
    expect(read?.arrangement.active).toBe(0);
  });

  it('remembers nothing with no key or no storage, and keeps going when saving is refused', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(workspaceMemory(null, 'stocks').read()).toBeNull();
    expect(workspaceMemory(memoryStorage(), undefined).read()).toBeNull();
    expect(() => workspaceMemory(full, 'stocks').write(workspace)).not.toThrow();
    warn.mockRestore();
  });
});

describe("a host's opening arrangement (rule 23)", () => {
  const opens = {
    grid: 'stacked' as const,
    securities: ['Banks', 'NIFTY 50'],
    links: { timeframe: true, zoom: true },
  };

  it('sets the grid and the securities, each cell keeping the timeframe remembered for its place', () => {
    const remembered: Arrangement = {
      grid: 'side-by-side',
      cells: [cell('IT', 'W'), cell('NIFTY 50', 'M')],
      active: 1,
    };
    expect(opened(opens, remembered)).toEqual({
      grid: 'stacked',
      cells: [cell('Banks', 'W'), cell('NIFTY 50', 'M')],
      active: 0,
    });
  });

  it('keeps each cell’s bar shape for its place', () => {
    const remembered: Arrangement = {
      grid: 'stacked',
      cells: [{ ...cell('IT'), shape: 'volumeWidth' }, cell('NIFTY 50')],
      active: 0,
    };
    expect(opened(opens, remembered).cells.map((each) => each.shape)).toEqual([
      'volumeWidth',
      null,
    ]);
  });

  it('opens each cell on its first timeframe when nothing is remembered for its place', () => {
    expect(opened(opens, one).cells).toEqual([cell('Banks', 'D'), cell('NIFTY 50', null)]);
    expect(opened(opens, null).cells.map((each) => each.timeframe)).toEqual([null, null]);
  });
});
