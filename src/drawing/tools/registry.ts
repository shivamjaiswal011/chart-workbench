import { PARALLEL_CHANNEL, RECTANGLE } from './areas';
import { FIBONACCI_RETRACEMENT } from './fibonacci';
import { HORIZONTAL_LINE, HORIZONTAL_RAY, SEGMENT, TREND_LINE, VERTICAL_LINE } from './lines';
import { MEASURE } from './measure';
import { POSITION } from './position';
import { TEXT_NOTE } from './text-note';
import type { Tool } from './tool';

/** Every tool, in the tool rail's order (docs/ui/design.md, "The chart surface"). */
export const TOOLS: readonly Tool[] = [
  TREND_LINE,
  SEGMENT,
  HORIZONTAL_LINE,
  HORIZONTAL_RAY,
  VERTICAL_LINE,
  RECTANGLE,
  PARALLEL_CHANNEL,
  FIBONACCI_RETRACEMENT,
  POSITION,
  MEASURE,
  TEXT_NOTE,
];

/** The tool a stored drawing names, or undefined for one this version doesn't know. */
export function findTool(id: string): Tool | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
