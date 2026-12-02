import type { Drawing } from './model';

/** How many changes can be undone (docs/algorithms/drawings.md, rule 8). */
export const HISTORY_DEPTH = 50;

/** The lists of drawings before and after the current one. */
export interface History {
  undoable: Drawing[][];
  redoable: Drawing[][];
}

/** The current drawings with the history around them. */
export interface DrawingsState {
  drawings: Drawing[];
  history: History;
}

export const EMPTY_HISTORY: History = { undoable: [], redoable: [] };

/** The state after a change to `next`: the old list becomes undoable, and nothing is redoable. */
export function afterChange(current: DrawingsState, next: Drawing[]): DrawingsState {
  const undoable = [...current.history.undoable, current.drawings].slice(-HISTORY_DEPTH);
  return { drawings: next, history: { undoable, redoable: [] } };
}

/** The state one change back, or the same state when there is nothing to undo. */
export function afterUndo(current: DrawingsState): DrawingsState {
  const previous = current.history.undoable.at(-1);
  if (!previous) return current;
  const undoable = current.history.undoable.slice(0, -1);
  const redoable = [...current.history.redoable, current.drawings];
  return { drawings: previous, history: { undoable, redoable } };
}

/** The state one undone change forward, or the same state when there is nothing to redo. */
export function afterRedo(current: DrawingsState): DrawingsState {
  const next = current.history.redoable.at(-1);
  if (!next) return current;
  const redoable = current.history.redoable.slice(0, -1);
  const undoable = [...current.history.undoable, current.drawings];
  return { drawings: next, history: { undoable, redoable } };
}
