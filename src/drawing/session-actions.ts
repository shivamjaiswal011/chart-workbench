import { restyled, withChanged, withoutDrawing } from './edit';
import type { Drawing, DrawingStyle } from './model';
import { cancel, commit, redo, undo, type Session } from './session';
import { findTool } from './tools/registry';

/** Arms the tool, or disarms it when it is the one already armed. */
export function armTool(session: Session, toolId: string): void {
  const tool = findTool(toolId);
  const isArmed = session.placing?.tool.id === toolId;
  cancel(session);
  if (tool && !isArmed)
    session.placing = { tool, timeframe: session.setup.axis.timeframe, clicked: [] };
  session.setup.refresh();
}

function changeSelected(session: Session, change: (drawing: Drawing) => Drawing): void {
  if (session.selectedId)
    commit(session, withChanged(session.state.drawings, session.selectedId, change));
}

export function restyleSelected(session: Session, change: Partial<DrawingStyle>): void {
  changeSelected(session, (drawing) => restyled(drawing, change));
}

export function toggleLockOnSelected(session: Session): void {
  changeSelected(session, (drawing) => ({ ...drawing, locked: !drawing.locked }));
}

/** Deletes the selected drawing, unless it is locked. */
export function removeSelected(session: Session): void {
  if (!session.selectedId) return;
  const next = withoutDrawing(session.state.drawings, session.selectedId);
  if (next.length === session.state.drawings.length) return;
  session.selectedId = null;
  commit(session, next);
}

export function removeAll(session: Session): void {
  session.selectedId = null;
  commit(session, []);
}

/** Keeps a newly placed drawing, selected as TradingView leaves it. */
export function keep(session: Session, drawing: Drawing): void {
  session.selectedId = drawing.id;
  commit(session, [...session.state.drawings, drawing]);
}

export function toggleMagnet(session: Session): void {
  session.magnet = !session.magnet;
  session.setup.refresh();
}

/** Hides or shows every drawing; hiding also drops whatever was half done. */
export function toggleHidden(session: Session): void {
  session.hidden = !session.hidden;
  cancel(session);
}

/** Escape, Delete, undo and redo (drawings.md, rules 1 and 8). */
export function onKey(session: Session, event: KeyboardEvent): void {
  const withCommand = event.ctrlKey || event.metaKey;
  if (event.key === 'Escape') cancel(session);
  else if (event.key === 'Delete' || event.key === 'Backspace') removeSelected(session);
  else if (withCommand && event.key.toLowerCase() === 'z') (event.shiftKey ? redo : undo)(session);
  else return;
  event.preventDefault();
}
