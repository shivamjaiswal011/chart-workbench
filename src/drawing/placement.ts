import { axisPosition, type Timeline } from './anchor-position';
import { DEFAULT_STYLE, type Anchor, type Drawing } from './model';
import type { AxisPoint, Tool } from './tools/tool';

/** A drawing being placed: its tool and the anchors clicked so far (drawings.md, rule 1). */
export interface Placing {
  tool: Tool;
  timeframe: string;
  clicked: Anchor[];
}

/** What a click did: nothing (refused), one more anchor, or a finished drawing. */
export type ClickOutcome =
  | { kind: 'refused' }
  | { kind: 'continued'; placing: Placing }
  | { kind: 'finished'; drawing: Drawing };

function axisPoints(anchors: Anchor[], timeline: Timeline): AxisPoint[] {
  return anchors.map((anchor) => ({
    bar: axisPosition(anchor, timeline) ?? Number.NaN,
    price: anchor.price,
  }));
}

function finished(placing: Placing, anchors: Anchor[]): Drawing {
  const { tool, timeframe } = placing;
  const completed = tool.completed ? tool.completed(anchors) : anchors;
  const base = { id: crypto.randomUUID(), tool: tool.id, timeframe, anchors: completed };
  return { ...base, style: DEFAULT_STYLE, locked: false, hidden: false, text: '' };
}

/** The outcome of clicking `anchor` while placing: refused by the tool's rule 4, continued, or finished. */
export function afterClick(placing: Placing, anchor: Anchor, timeline: Timeline): ClickOutcome {
  const clicked = [...placing.clicked, anchor];
  if (!placing.tool.accepts(axisPoints(clicked, timeline))) return { kind: 'refused' };
  if (clicked.length < placing.tool.clickCount)
    return { kind: 'continued', placing: { ...placing, clicked } };
  return { kind: 'finished', drawing: finished(placing, clicked) };
}

/** The anchors to preview while placing: those clicked, the cursor, and the tool's own additions. */
export function previewAnchors(placing: Placing, cursor: Anchor): Anchor[] {
  const anchors = [...placing.clicked, cursor];
  const isLastClick = anchors.length === placing.tool.clickCount;
  return isLastClick && placing.tool.completed ? placing.tool.completed(anchors) : anchors;
}
