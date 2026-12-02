/** Turns a token name or any CSS colour into one the canvas can paint. */
export type ColourOf = (colour: string) => string;

const TOKEN_PREFIX = '--cw-';
const OPAQUE = 255;

function tokenValue(container: HTMLElement, name: string): string {
  return getComputedStyle(container)
    .getPropertyValue(TOKEN_PREFIX + name)
    .trim();
}

/** A token's value as a number: an opacity, or a size in pixels. */
export function numberToken(container: HTMLElement, name: string): number {
  const value = Number.parseFloat(tokenValue(container, name));
  if (Number.isNaN(value))
    throw new Error(`chart-workbench: the token ${TOKEN_PREFIX}${name} is not a number`);
  return value;
}

/** A token's value as text (the font stack). */
export function textToken(container: HTMLElement, name: string): string {
  return tokenValue(container, name);
}

function paintedColour(context: CanvasRenderingContext2D, cssColour: string): string {
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = cssColour;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
  return `rgba(${red}, ${green}, ${blue}, ${((alpha ?? OPAQUE) / OPAQUE).toFixed(3)})`;
}

function canvasContext(): CanvasRenderingContext2D {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('chart-workbench: this browser has no 2D canvas');
  return context;
}

/**
 * A resolver for the container's theme. A token's value can be `light-dark()` or `oklch()`,
 * which the chart engine can't read, so each colour is resolved by the browser on a probe
 * element and read back from a painted pixel as rgba.
 */
export function colourResolver(container: HTMLElement): ColourOf {
  const probe = container.appendChild(document.createElement('span'));
  probe.hidden = true;
  const context = canvasContext();
  const resolved = new Map<string, string>();
  return (colour) => {
    const known = resolved.get(colour);
    if (known) return known;
    probe.style.color = tokenValue(container, colour) ? `var(${TOKEN_PREFIX}${colour})` : colour;
    const painted = paintedColour(context, getComputedStyle(probe).color);
    resolved.set(colour, painted);
    return painted;
  };
}

/** The colour at an opacity, for a band or a volume bar behind its parts. */
export function withOpacity(rgba: string, opacity: number): string {
  const [red, green, blue] = rgba.match(/[\d.]+/g) ?? [];
  if (blue === undefined) throw new Error(`chart-workbench: "${rgba}" is not a resolved colour`);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}
