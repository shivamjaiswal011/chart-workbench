import type { PricePane } from '../engine/chart-engine';
import type { Bar } from '../host-contract';
import { numberToken, textToken, type ColourOf } from '../theme';
import { createTextEntry, type TextEntry } from '../ui/text-entry';
import type { DrawingStore } from './drawing-store';
import type { Point } from './geometry';
import { EMPTY_HISTORY } from './history';
import { labelSizer, paintScene, type DrawingLook } from './paint';
import { pointerDown, pointerMove, pointerUp, type OnFinished } from './pointer';
import type { SceneAxis } from './scene';
import { cancel, currentScene, type Session } from './session';
import { keep, onKey } from './session-actions';
import { createControls, showState, type Controls } from './session-controls';

/** Where the drawing tools go on the page, and what they draw on. */
export interface DrawingLayerSetup {
  root: HTMLElement;
  topBarSlot: HTMLElement;
  railSlot: HTMLElement;
  stage: HTMLElement;
  chart: HTMLElement;
  pane: PricePane;
  store: DrawingStore;
  colourOf: ColourOf;
}

/** The drawing tools on a chart. */
export interface DrawingLayer {
  /** Places the drawings on a timeframe's bars; whatever was half done is dropped. */
  showTimeline: (axis: SceneAxis, bars: Bar[]) => void;
  /** Takes the layer's listeners off. */
  detach: () => void;
}

/** Before the first timeframe is shown there are no bars to draw on. */
const NO_TIMELINE: SceneAxis = { times: [], anchorBy: 'time', timeframe: '' };

const TEXT_NOTE = 'text-note';

function drawingLook(root: HTMLElement, colourOf: ColourOf): DrawingLook {
  return {
    colourOf,
    bandOpacity: numberToken(root, 'band-opacity'),
    handleRadius: numberToken(root, 'handle-radius'),
    font: textToken(root, 'font'),
    textSize: numberToken(root, 'text-small'),
  };
}

function newSession(setup: DrawingLayerSetup, refresh: () => void): Session {
  const look = drawingLook(setup.root, setup.colourOf);
  const { pane, store } = setup;
  const timeline = { axis: NO_TIMELINE, bars: [] };
  return {
    setup: { pane, ...timeline, store, look, sizeOf: labelSizer(look), refresh },
    state: { drawings: store.read(), history: EMPTY_HISTORY },
    placing: null,
    cursor: null,
    selectedId: null,
    drag: null,
    draft: null,
    pricePan: null,
    magnet: true,
    hidden: false,
  };
}

function pointOn(chart: HTMLElement, event: PointerEvent): Point {
  const box = chart.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

function isOnPricePane(pane: PricePane, point: Point): boolean {
  const { width, height } = pane.size();
  return point.x >= 0 && point.y >= 0 && point.x <= width && point.y <= height;
}

/** The point of a primary press on the price pane, or null for any other press. */
function pressedPoint(setup: DrawingLayerSetup, event: PointerEvent): Point | null {
  const point = pointOn(setup.chart, event);
  return event.button === 0 && isOnPricePane(setup.pane, point) ? point : null;
}

/** Listens until `signal` aborts. Capture phase: a grabbed drawing must hold the view before the engine pans. */
function listenToPointer(session: Session, setup: DrawingLayerSetup, wiring: Wiring): void {
  const { chart, root } = setup;
  const options = { capture: true, signal: wiring.signal };
  const press = (event: PointerEvent) => {
    const point = pressedPoint(setup, event);
    if (!point) return;
    root.focus({ preventScroll: true });
    pointerDown(session, point, wiring.onFinished);
  };
  const move = (event: PointerEvent) => pointerMove(session, pointOn(chart, event));
  chart.addEventListener('pointerdown', press, options);
  chart.addEventListener('pointermove', move, options);
  window.addEventListener('pointerup', () => pointerUp(session), { signal: wiring.signal });
  root.addEventListener('keydown', (event) => onKey(session, event), { signal: wiring.signal });
}

/** What the listeners are wired with: what a finished drawing goes to, and when to stop listening. */
interface Wiring {
  onFinished: OnFinished;
  signal: AbortSignal;
}

/** A finished drawing is kept at once, except a text note, which first asks for its words. */
function finisher(session: Session, textEntry: TextEntry): OnFinished {
  return (drawing, at) => {
    if (drawing.tool !== TEXT_NOTE) return keep(session, drawing);
    // The tool is done with its click, so the rail stops showing it armed while the reader types.
    session.setup.refresh();
    textEntry.ask(at, (text) =>
      text ? keep(session, { ...drawing, text }) : session.setup.refresh(),
    );
  };
}

function mountControls(setup: DrawingLayerSetup, controls: Controls, textEntry: TextEntry): void {
  setup.topBarSlot.append(controls.topBar.element);
  setup.railSlot.append(controls.rail.element);
  setup.stage.append(controls.drawingBar.element, textEntry.element);
}

function paintWith(session: Session): (context: CanvasRenderingContext2D) => void {
  return (context) => {
    const painting = { items: currentScene(session), selectedId: session.selectedId };
    paintScene(context, painting, session.setup.look);
  };
}

/** Moves the session onto another timeframe's bars, dropping whatever was half done. */
function showTimeline(session: Session, axis: SceneAxis, bars: Bar[]): void {
  Object.assign(session.setup, { axis, bars });
  cancel(session);
}

/** Another chart changed this security's drawings: take its list, as there is one list per security. */
function takeOutsideChange(session: Session): void {
  session.state = { drawings: session.setup.store.read(), history: EMPTY_HISTORY };
  cancel(session);
}

/** Starts everything the layer listens to; aborting the returned controller stops all of it. */
function startListening(
  session: Session,
  setup: DrawingLayerSetup,
  textEntry: TextEntry,
): AbortController {
  const listening = new AbortController();
  const wiring = { onFinished: finisher(session, textEntry), signal: listening.signal };
  listenToPointer(session, setup, wiring);
  const stopFollowing = setup.store.onOutsideChange?.(() => takeOutsideChange(session));
  listening.signal.addEventListener('abort', () => stopFollowing?.());
  return listening;
}

/** Puts the drawing tools on a chart: the top bar, the rail, the drawing bar and the drawings themselves. */
export function attachDrawingLayer(setup: DrawingLayerSetup): DrawingLayer {
  const mounted: { controls?: Controls } = {};
  const refresh = () => mounted.controls && showState(session, mounted.controls, setup.root);
  const session = newSession(setup, refresh);
  const controls = (mounted.controls = createControls(session, setup));
  const textEntry = createTextEntry();
  mountControls(setup, controls, textEntry);
  setup.pane.setOverlay(paintWith(session));
  const listening = startListening(session, setup, textEntry);
  refresh();
  return {
    showTimeline: (axis, bars) => showTimeline(session, axis, bars),
    detach: () => listening.abort(),
  };
}
