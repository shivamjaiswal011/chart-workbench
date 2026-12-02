import { axisPosition, type Timeline } from './anchor-position';
import type { PaintedDrawing } from './hit-test';
import type { Anchor, Drawing } from './model';
import { findTool } from './tools/registry';
import type { PaneView, PlacedAnchor } from './tools/tool';

/** The price pane's geometry: its size and where a bar position and a price fall on it. */
export interface PaneGeometry extends PaneView {
  xOfBar: (position: number) => number | null;
}

/** The timeline a drawing is placed on: the shown timeframe's times and how anchors are read. */
export interface SceneAxis {
  times: Timeline['times'];
  anchorBy: Timeline['anchorBy'];
  timeframe: string;
}

export function timelineFor(drawingTimeframe: string, axis: SceneAxis): Timeline {
  return {
    times: axis.times,
    anchorBy: axis.anchorBy,
    isWhereDrawn: drawingTimeframe === axis.timeframe,
  };
}

function placedAnchor(
  anchor: Anchor,
  timeline: Timeline,
  pane: PaneGeometry,
): PlacedAnchor | undefined {
  const bar = axisPosition(anchor, timeline);
  if (bar === undefined) return undefined;
  const x = pane.xOfBar(bar);
  const y = pane.yOfPrice(anchor.price);
  if (x === null || !Number.isFinite(y)) return undefined;
  return { bar, price: anchor.price, x, y, time: anchor.time };
}

/** Every anchor on the screen, or undefined when the timeline or the pane can't place one of them. */
export function placedAnchors(
  drawing: Drawing,
  axis: SceneAxis,
  pane: PaneGeometry,
): PlacedAnchor[] | undefined {
  const timeline = timelineFor(drawing.timeframe, axis);
  const placed = drawing.anchors.map((anchor) => placedAnchor(anchor, timeline, pane));
  return placed.every((anchor) => anchor !== undefined) ? (placed as PlacedAnchor[]) : undefined;
}

/** A drawing with its shapes and its anchors' screen points (its handles when selected). */
export interface SceneItem extends PaintedDrawing {
  drawing: Drawing;
  handles: PlacedAnchor[];
}

function sceneItem(drawing: Drawing, axis: SceneAxis, pane: PaneGeometry): SceneItem | undefined {
  const tool = findTool(drawing.tool);
  const anchors = placedAnchors(drawing, axis, pane);
  // An unknown tool (a newer version's drawing) or an anchor off this timeframe: not painted, not lost.
  if (!tool || !anchors || anchors.length < tool.clickCount) return undefined;
  const shapes = tool.shapes({ anchors, pane, text: drawing.text });
  return { id: drawing.id, drawing, shapes, handles: anchors };
}

/** What to paint and hit-test: every drawing that isn't hidden and can be placed, in drawn order. */
export function scene(drawings: Drawing[], axis: SceneAxis, pane: PaneGeometry): SceneItem[] {
  return drawings
    .filter((drawing) => !drawing.hidden)
    .map((drawing) => sceneItem(drawing, axis, pane))
    .filter((item) => item !== undefined);
}
