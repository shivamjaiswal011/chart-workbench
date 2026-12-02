import type { ColourOf } from '../theme';
import { createDrawingBar, type DrawingBar } from '../ui/drawing-bar';
import { createToolRail, type ToolRail } from '../ui/tool-rail';
import { createTopBar, type TopBar } from '../ui/top-bar';
import { redo, selectedDrawing, undo, type Session } from './session';
import * as actions from './session-actions';

/** The controls a session keeps in step with itself. */
export interface Controls {
  topBar: TopBar;
  rail: ToolRail;
  drawingBar: DrawingBar;
}

const TOOLS_OPEN = 'cw-tools-open';
const PLACING = 'cw-placing';

function topBarFor(session: Session, root: HTMLElement): TopBar {
  return createTopBar({
    undo: () => undo(session),
    redo: () => redo(session),
    toggleMagnet: () => actions.toggleMagnet(session),
    toggleTools: () => root.classList.toggle(TOOLS_OPEN),
  });
}

function railFor(session: Session, root: HTMLElement): ToolRail {
  // Picking a tool closes the Draw grid a narrow container opened.
  const armTool = (toolId: string) => {
    root.classList.remove(TOOLS_OPEN);
    actions.armTool(session, toolId);
  };
  const toggleHidden = () => actions.toggleHidden(session);
  return createToolRail({ armTool, toggleHidden, deleteAll: () => actions.removeAll(session) });
}

function drawingBarFor(session: Session, colourOf: ColourOf): DrawingBar {
  const barActions = {
    restyle: (change: Parameters<typeof actions.restyleSelected>[1]) =>
      actions.restyleSelected(session, change),
    toggleLock: () => actions.toggleLockOnSelected(session),
    remove: () => actions.removeSelected(session),
  };
  return createDrawingBar(barActions, colourOf);
}

/** What the controls are built on: the workbench's root (for its state classes) and its colours. */
export interface ControlsSetup {
  root: HTMLElement;
  colourOf: ColourOf;
}

export function createControls(session: Session, { root, colourOf }: ControlsSetup): Controls {
  return {
    topBar: topBarFor(session, root),
    rail: railFor(session, root),
    drawingBar: drawingBarFor(session, colourOf),
  };
}

/** Brings every control and the painted drawings in line with the session. */
export function showState(session: Session, controls: Controls, root: HTMLElement): void {
  const { history, drawings } = session.state;
  const canUndo = history.undoable.length > 0;
  controls.topBar.showHistory({ canUndo, canRedo: history.redoable.length > 0 });
  controls.topBar.showMagnet(session.magnet);
  controls.rail.showArmed(session.placing?.tool.id ?? null);
  controls.rail.showHidden(session.hidden);
  controls.rail.showCount(drawings.length);
  // The bar would sit under the pointer mid-drag, so it waits for the release.
  controls.drawingBar.show(session.drag ? null : selectedDrawing(session));
  root.classList.toggle(PLACING, session.placing !== null);
  session.setup.pane.repaint();
}
