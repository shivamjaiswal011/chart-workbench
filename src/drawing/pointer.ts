import { anchorForClick, axisPosition, type AxisClick } from './anchor-position';
import { canMove, shifted, withAnchor, withChanged } from './edit';
import type { Point } from './geometry';
import { nearestDrawing } from './hit-test';
import type { Anchor, Drawing } from './model';
import { afterClick } from './placement';
import { beginPricePan, continuePricePan } from './price-pan';
import { timelineFor } from './scene';
import { commit, currentScene, selectedDrawing, type Session } from './session';

/** The magnet's reach: a click this close to a bar's high or low lands on it (drawings.md, rule 5). */
export const SNAP_PIXELS = 8;
/** How close a press must be to a selected drawing's anchor to grab it. */
const HANDLE_PIXELS = 8;

/** Called when a drawing is finished, before it is kept: a text note asks for its words first. */
export type OnFinished = (drawing: Drawing, at: Point) => void;

/** The click with its price moved onto the bar's high or low when the magnet is on and one is near. */
function magnetised(session: Session, click: AxisClick, point: Point): AxisClick {
  const hovered = session.magnet ? session.setup.bars[click.bar] : undefined;
  if (!hovered) return click;
  const isNear = (extreme: number) => {
    const y = session.setup.pane.yOfPrice(extreme);
    return y !== null && Math.abs(y - point.y) <= SNAP_PIXELS;
  };
  return { ...click, price: [hovered.high, hovered.low].find(isNear) ?? click.price };
}

/** The anchor under the pointer on the shown timeframe, or null off the pane's scales. */
export function anchorAt(session: Session, point: Point): Anchor | null {
  const { pane, axis } = session.setup;
  const bar = pane.barAtX(point.x);
  const price = pane.priceAtY(point.y);
  if (bar === null || price === null || axis.times.length === 0) return null;
  const timeline = timelineFor(axis.timeframe, axis);
  return anchorForClick(magnetised(session, { bar, price }, point), timeline);
}

function place(session: Session, point: Point, onFinished: OnFinished): void {
  const anchor = anchorAt(session, point);
  if (!session.placing || !anchor) return;
  const { axis } = session.setup;
  const outcome = afterClick(session.placing, anchor, timelineFor(axis.timeframe, axis));
  if (outcome.kind === 'refused') return;
  if (outcome.kind === 'continued') {
    session.placing = outcome.placing;
    return session.setup.refresh();
  }
  Object.assign(session, { placing: null, cursor: null });
  onFinished(outcome.drawing, point);
}

function grabbedHandle(session: Session, point: Point): number {
  const selected = currentScene(session).find((item) => item.id === session.selectedId);
  if (!selected || !canMove(selected.drawing)) return -1;
  return selected.handles.findIndex(
    (handle) => Math.hypot(handle.x - point.x, handle.y - point.y) <= HANDLE_PIXELS,
  );
}

function beginBodyDrag(session: Session, point: Point): void {
  const original = selectedDrawing(session);
  const startBar = session.setup.pane.barAtX(point.x);
  const startPrice = session.setup.pane.priceAtY(point.y);
  if (!original || !canMove(original) || startBar === null || startPrice === null) return;
  session.drag = { kind: 'body', startBar, startPrice, original };
  session.setup.pane.holdView(true);
}

function selectOrGrab(session: Session, point: Point): void {
  const handle = grabbedHandle(session, point);
  if (handle >= 0) {
    session.drag = { kind: 'handle', index: handle };
    return session.setup.pane.holdView(true);
  }
  session.selectedId = nearestDrawing(currentScene(session), point, session.setup.sizeOf) ?? null;
  beginBodyDrag(session, point);
  // A press on empty space may become a drag that moves the price (navigation.md, rule 2).
  if (!session.selectedId) session.pricePan = beginPricePan(session.setup.pane, point.y);
  session.setup.refresh();
}

/** A press on the price pane: the next anchor of the armed tool, or a selection that may become a drag. */
export function pointerDown(session: Session, point: Point, onFinished: OnFinished): void {
  if (session.hidden) return;
  if (session.placing) place(session, point, onFinished);
  else selectOrGrab(session, point);
}

function draggedDrawing(session: Session, point: Point): Drawing | null {
  const { drag } = session;
  const anchor = anchorAt(session, point);
  const current = session.state.drawings.find((drawing) => drawing.id === session.selectedId);
  if (!drag || !anchor || !current) return null;
  if (drag.kind === 'handle') return withAnchor(current, drag.index, anchor);
  const { axis, pane } = session.setup;
  const timeline = timelineFor(drag.original.timeframe, axis);
  const bars = (pane.barAtX(point.x) ?? drag.startBar) - drag.startBar;
  const price = (pane.priceAtY(point.y) ?? drag.startPrice) - drag.startPrice;
  return shifted(drag.original, { bars, price }, timeline);
}

/** A move over the price pane: the price follows a drag on empty space, the preview a placing, the drawing a drag. */
export function pointerMove(session: Session, point: Point): void {
  const { pane } = session.setup;
  if (session.pricePan) session.pricePan = continuePricePan(session.pricePan, pane, point.y);
  if (session.placing) session.cursor = anchorAt(session, point);
  else if (session.drag) session.draft = draggedDrawing(session, point) ?? session.draft;
  else return;
  pane.repaint();
}

function hasMoved(before: Drawing | undefined, after: Drawing, session: Session): boolean {
  if (!before) return false;
  const timeline = timelineFor(after.timeframe, session.setup.axis);
  const place = (drawing: Drawing) =>
    drawing.anchors.map((each) => [axisPosition(each, timeline), each.price]);
  return JSON.stringify(place(before)) !== JSON.stringify(place(after));
}

/** A release: a drag that moved the drawing becomes one change in the history. */
export function pointerUp(session: Session): void {
  session.pricePan = null;
  const { draft } = session;
  if (!session.drag) return;
  Object.assign(session, { drag: null, draft: null });
  session.setup.pane.holdView(false);
  const before = session.state.drawings.find((drawing) => drawing.id === draft?.id);
  if (draft && hasMoved(before, draft, session)) {
    commit(
      session,
      withChanged(session.state.drawings, draft.id, () => draft),
    );
  } else session.setup.refresh();
}
