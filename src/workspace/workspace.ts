import type { ViewMemory } from '../chart/view-memory';
import { DrawingHub } from '../drawing/drawing-store';
import type { Time } from '../drawing/model';
import type { CatalogueHost } from '../host-contract';
import type { KeyValueStorage } from '../page-storage';
import type { KeptInputs } from '../securities/security-loads';
import { SecurityCell } from '../security-cell';
import { element } from '../ui/controls';
import { createGridMenu, type GridMenu } from '../ui/grid-menu';
import { createLayoutsMenu, type LayoutsMenu } from '../ui/layouts-menu';
import { extraHeights } from './row-heights';
import {
  workspaceMemory,
  type Workspace as Remembered,
  type WorkspaceMemory,
} from './workspace-memory';
import {
  differsFrom,
  findLayout,
  onGrid,
  withCell,
  withoutLayout,
  withSaved,
  type CellView,
  type Grid,
} from './workspace-state';

/** What a workspace is built from. */
export interface WorkspaceSetup {
  root: HTMLElement;
  host: CatalogueHost;
  storage: KeyValueStorage | null;
}

/** One cell of the grid on the page: its box, its place in the shared bar and rail, and its chart. */
interface Slot {
  box: HTMLElement;
  barHost: HTMLElement;
  railHost: HTMLElement;
  cell: SecurityCell;
}

const ACTIVE = 'cw-active';

function child(parent: HTMLElement, className: string): HTMLElement {
  return parent.appendChild(element('div', className));
}

/**
 * A catalogue host's workbench: a grid of charts sharing one top bar and one tool rail, which act
 * on the active chart, and the saved layouts (securities-grid-and-layouts.md, rules 7 to 17).
 */
export class Workspace {
  private state: Remembered;
  private slots: Slot[] = [];
  /** Each cell's chart's own height, by cell; undefined while it shows no chart. */
  private ownHeights: (number | undefined)[] = [];
  private readonly memory: WorkspaceMemory;
  private readonly hub: DrawingHub;
  private readonly kept: KeptInputs = new Map();
  private readonly barHosts: HTMLElement;
  private readonly railHosts: HTMLElement;
  private readonly cells: HTMLElement;
  private readonly gridMenu: GridMenu;
  private readonly layoutsMenu: LayoutsMenu;

  constructor(private readonly setup: WorkspaceSetup) {
    const { root, host, storage } = setup;
    this.memory = workspaceMemory(storage, host.storageKey);
    this.hub = new DrawingHub(storage);
    this.state = this.memory.read() ?? this.fresh();
    this.gridMenu = createGridMenu(this.setGrid);
    this.layoutsMenu = createLayoutsMenu(this.layoutActions());
    const bar = child(root, 'cw-grid-bar');
    this.barHosts = child(bar, 'cw-bar-hosts');
    bar.append(this.gridMenu.element, this.layoutsMenu.element);
    const body = child(root, 'cw-grid-body');
    this.railHosts = child(body, 'cw-rail-hosts');
    this.cells = child(body, 'cw-cells');
    this.rebuild();
  }

  destroy = (): void => {
    for (const slot of this.slots) slot.cell.destroy();
  };

  /** The workbench with nothing remembered: one chart on the host's opening security. */
  private fresh(): Remembered {
    const cell = { security: this.setup.host.startWith, timeframe: null, indicators: null };
    return { arrangement: { grid: 'one', cells: [cell], active: 0 }, layouts: [], current: null };
  }

  private layoutActions() {
    return {
      switchTo: this.switchTo,
      save: this.save,
      saveAs: this.saveAs,
      remove: this.removeLayout,
    };
  }

  // --- what the menus ask for ---

  private setGrid = (grid: Grid): void => {
    this.state = { ...this.state, arrangement: onGrid(this.state.arrangement, grid) };
    this.rebuild();
  };

  private switchTo = (name: string): void => {
    const layout = findLayout(this.state.layouts, name);
    if (!layout) return;
    const arrangement = { grid: layout.grid, cells: layout.cells, active: 0 };
    this.state = { ...this.state, arrangement, current: layout.name };
    this.rebuild();
  };

  private save = (): void => {
    if (this.state.current) this.saveAs(this.state.current);
  };

  private saveAs = (name: string): void => {
    const layouts = withSaved(this.state.layouts, name, this.state.arrangement);
    this.state = { ...this.state, layouts, current: findLayout(layouts, name)?.name ?? null };
    this.remember();
  };

  private removeLayout = (name: string): void => {
    const layouts = withoutLayout(this.state.layouts, name);
    const current = findLayout(layouts, this.state.current ?? '') ? this.state.current : null;
    this.state = { ...this.state, layouts, current };
    this.remember();
  };

  // --- the grid on the page ---

  /** Takes every cell down and builds the arrangement afresh; kept inputs make it quick. */
  private rebuild(): void {
    for (const slot of this.slots) {
      slot.cell.destroy();
      for (const each of [slot.box, slot.barHost, slot.railHost]) each.remove();
    }
    this.ownHeights = [];
    this.cells.dataset.grid = this.state.arrangement.grid;
    this.slots = this.state.arrangement.cells.map((_, index) => this.slot(index));
    this.showActive();
    this.remember();
  }

  private slot(index: number): Slot {
    const box = child(this.cells, 'cw-cell');
    // Capture: the press that makes a cell active is also the cell's own (a pick, an anchor).
    box.addEventListener('pointerdown', () => this.activate(index), { capture: true });
    box.addEventListener('focusin', () => this.activate(index));
    const hosts = {
      topBar: child(this.barHosts, 'cw-host'),
      rail: child(this.railHosts, 'cw-host'),
    };
    const cell = new SecurityCell({ ...this.shared(), ...this.told(index), box, hosts });
    return { box, barHost: hosts.topBar, railHost: hosts.rail, cell };
  }

  /** A cell's own memory, and what it tells the workspace about its cursor and its height. */
  private told(index: number) {
    return {
      memory: this.cellMemory(index),
      onHover: (time: Time | null) => this.mirror(index, time),
      onOwnHeight: (height: number | undefined) => this.levelRows(index, height),
    };
  }

  /** What every cell of the workspace is given alike. */
  private shared() {
    return { host: this.setup.host, hub: this.hub, kept: this.kept };
  }

  /** A cell's own remembered view, kept as its place in the arrangement (rule 10). */
  private cellMemory(index: number): ViewMemory {
    const nothing = { security: null, timeframe: null, indicators: null };
    const read = () => this.state.arrangement.cells[index] ?? nothing;
    const write: ViewMemory['write'] = ({ security, ...rest }) => {
      // A cell always shows some security, so a change never clears it.
      const change: Partial<CellView> = security ? { ...rest, security } : rest;
      this.state = { ...this.state, arrangement: withCell(this.state.arrangement, index, change) };
      this.remember();
    };
    return { read, write };
  }

  private activate(index: number): void {
    if (this.state.arrangement.active === index) return;
    this.state = { ...this.state, arrangement: { ...this.state.arrangement, active: index } };
    this.showActive();
    this.remember();
  }

  /** Marks the active cell and shows its controls alone in the shared bar and rail (rule 8). */
  private showActive(): void {
    const { active, grid } = this.state.arrangement;
    this.slots.forEach((slot, index) => {
      const isActive = index === active;
      slot.box.classList.toggle(ACTIVE, isActive);
      slot.barHost.hidden = !isActive;
      slot.railHost.hidden = !isActive;
    });
    this.gridMenu.showChosen(grid);
  }

  /** The cursor's time on one cell shown on the others (rule 11); only a real cursor is followed. */
  private mirror(from: number, time: Time | null): void {
    if (!this.slots[from]?.box.matches(':hover')) return;
    this.slots.forEach((slot, index) => {
      if (index !== from) slot.cell.pointAt(time);
    });
  }

  /** A cell's chart changed height: every chart is told how much to take so rows stay level (rule 10a). */
  private levelRows(index: number, height: number | undefined): void {
    this.ownHeights[index] = height;
    const extras = extraHeights(this.ownHeights, this.state.arrangement.grid);
    this.slots.forEach((slot, at) => slot.cell.fill(extras[at] ?? 0));
  }

  /** Stores the workspace and brings the layouts menu in line with it. */
  private remember(): void {
    this.memory.write(this.state);
    const { layouts, current, arrangement } = this.state;
    const saved = current === null ? undefined : findLayout(layouts, current);
    const changed = saved !== undefined && differsFrom(arrangement, saved);
    this.layoutsMenu.show({ layouts, current, changed });
  }
}
