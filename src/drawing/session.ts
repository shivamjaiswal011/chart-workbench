import type { PricePane } from '../engine/chart-engine';
import type { Bar } from '../host-contract';
import type { DrawingStore } from './drawing-store';
import { afterChange, afterRedo, afterUndo, type DrawingsState } from './history';
import type { LabelSize } from './hit-test';
import { DEFAULT_STYLE, type Anchor, type Drawing } from './model';
import type { DrawingLook } from './paint';
import { previewAnchors, type Placing } from './placement';
import { scene, type PaneGeometry, type SceneAxis, type SceneItem } from './scene';
import type { PricePan } from './price-pan';
import { TREND_LINE } from './tools/lines';

/** What a drawing session works with. The axis and bars change when another timeframe is shown. */
export interface SessionSetup {
  pane: PricePane;
  axis: SceneAxis;
  bars: Bar[];
  store: DrawingStore;
  look: DrawingLook;
  sizeOf: LabelSize;
  /** Called after anything the reader can see has changed. */
  refresh: () => void;
}

/** A drawing being dragged: by one of its anchors, or by its body from where the drag began. */
export type Drag =
  | { kind: 'handle'; index: number }
  | { kind: 'body'; startBar: number; startPrice: number; original: Drawing };

/** The reader's drawings and what they are in the middle of doing. */
export interface Session {
  setup: SessionSetup;
  state: DrawingsState;
  placing: Placing | null;
  cursor: Anchor | null;
  selectedId: string | null;
  drag: Drag | null;
  /** The selected drawing as it is mid-drag, not yet in the history. */
  draft: Drawing | null;
  /** A drag on empty space that may move the price (navigation.md, rule 2). */
  pricePan: PricePan | null;
  magnet: boolean;
  hidden: boolean;
}

const PREVIEW_ID = 'preview';

export function paneGeometry(pane: PricePane): PaneGeometry {
  const yOfPrice = (price: number) => pane.yOfPrice(price) ?? Number.NaN;
  return { ...pane.size(), yOfPrice, xOfBar: pane.xOfBar };
}

/** The drawings as they look now: the dragged one in its dragged place, none while hidden. */
export function shownDrawings(session: Session): Drawing[] {
  if (session.hidden) return [];
  const { draft } = session;
  return session.state.drawings.map((drawing) =>
    draft && drawing.id === draft.id ? draft : drawing,
  );
}

/** The drawing being placed, as far as it has got: a plain line until its tool has its anchors. */
function previewDrawing(session: Session): Drawing[] {
  const { placing, cursor } = session;
  if (!placing || !cursor) return [];
  const anchors = previewAnchors(placing, cursor);
  const isWhole =
    anchors.length >= (placing.tool.completed?.(anchors).length ?? placing.tool.clickCount);
  const tool = isWhole ? placing.tool.id : TREND_LINE.id;
  const style = { ...DEFAULT_STYLE, dash: 'dashed' as const };
  const preview = { id: PREVIEW_ID, tool, timeframe: placing.timeframe, anchors, style };
  return [{ ...preview, locked: false, hidden: false, text: '' }];
}

/** Everything to paint: the drawings, then the one being placed. */
export function currentScene(session: Session): SceneItem[] {
  const { axis, pane } = session.setup;
  return scene([...shownDrawings(session), ...previewDrawing(session)], axis, paneGeometry(pane));
}

export function selectedDrawing(session: Session): Drawing | null {
  return shownDrawings(session).find((drawing) => drawing.id === session.selectedId) ?? null;
}

/** Makes `next` the drawings: into the history, into storage, onto the screen. */
export function commit(session: Session, next: Drawing[]): void {
  session.state = afterChange(session.state, next);
  session.setup.store.write(next);
  session.setup.refresh();
}

function stepHistory(session: Session, step: (state: DrawingsState) => DrawingsState): void {
  session.state = step(session.state);
  if (!selectedDrawing(session)) session.selectedId = null;
  session.setup.store.write(session.state.drawings);
  session.setup.refresh();
}

export const undo = (session: Session) => stepHistory(session, afterUndo);
export const redo = (session: Session) => stepHistory(session, afterRedo);

/** Stops whatever is half done: a placing, a drag, a selection. */
export function cancel(session: Session): void {
  const idle = { placing: null, cursor: null, drag: null, draft: null, selectedId: null };
  Object.assign(session, idle, { pricePan: null });
  session.setup.pane.holdView(false);
  session.setup.refresh();
}
