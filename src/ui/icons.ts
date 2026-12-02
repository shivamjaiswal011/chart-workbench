/** The library's own icons: 16 px, 1.5 px stroke, drawn as the shape each tool makes (design.md, "Shapes"). */
const PATHS: Record<string, string> = {
  'trend-line':
    '<path d="M4 11 12 5"/><circle cx="3" cy="12" r="1.5"/><circle cx="13" cy="4" r="1.5"/>',
  ray: '<path d="M4.5 10.5 15 2"/><circle cx="3.5" cy="11.5" r="1.5"/>',
  'horizontal-line': '<path d="M1 8h14"/>',
  'horizontal-ray': '<path d="M5 8h10"/><circle cx="3.5" cy="8" r="1.5"/>',
  'vertical-line': '<path d="M8 1v14"/>',
  rectangle: '<rect x="2" y="4" width="12" height="8"/>',
  'parallel-channel': '<path d="M2 10 14 3M2 14 14 7"/>',
  'fibonacci-retracement': '<path d="M2 3h12M2 7h12M2 10h12M2 13h12"/>',
  position:
    '<rect x="3" y="2" width="10" height="7"/><rect x="3" y="9" width="10" height="5" stroke-dasharray="2 2"/>',
  measure:
    '<rect x="2" y="3" width="12" height="10" stroke-dasharray="2 2"/><path d="M8 11V5M6 7l2-2 2 2"/>',
  'text-note': '<path d="M3 4V3h10v1M8 3v10M6 13h4"/>',
  hide: '<path d="M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/>',
  hidden:
    '<path d="M2 2l12 12M6.5 6.6A2 2 0 0 0 9.4 9.5M4.2 4.4C2.2 5.7 1 8 1 8s3 5 7 5c1.2 0 2.3-.4 3.3-1M7 3.1c.3 0 .7-.1 1-.1 4 0 7 5 7 5s-.6 1-1.700 2.200"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  indicators: '<path d="M2 12c2-6 4-6 6 0s4 6 6-8"/>',
  'grid-one': '<rect x="2" y="3" width="12" height="10"/>',
  'grid-side-by-side': '<rect x="2" y="3" width="12" height="10"/><path d="M8 3v10"/>',
  'grid-stacked': '<rect x="2" y="3" width="12" height="10"/><path d="M2 8h12"/>',
  'grid-four': '<rect x="2" y="3" width="12" height="10"/><path d="M8 3v10M2 8h12"/>',
  layouts: '<rect x="2" y="2" width="12" height="12"/><path d="M2 6h12M6 6v8"/>',
  trash: '<path d="M3 4h10M6 4V2h4v2M4.5 4l.5 10h6l.5-10"/>',
  undo: '<path d="M5 3 2 6l3 3"/><path d="M2 6h7a4 4 0 0 1 0 8H6"/>',
  redo: '<path d="m11 3 3 3-3 3"/><path d="M14 6H7a4 4 0 0 0 0 8h3"/>',
  magnet: '<path d="M4 2v6a4 4 0 0 0 8 0V2h-3v6a1 1 0 0 1-2 0V2z"/>',
  lock: '<rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>',
  draw: '<path d="m3 13 1-4 7-7 3 3-7 7z"/>',
};

const SVG_OPEN =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';

/** The icon's SVG markup. The markup is the library's own constant, never a host's text. */
export function iconMarkup(name: string): string {
  const path = PATHS[name];
  if (!path) throw new Error(`chart-workbench: no icon named "${name}"`);
  return `${SVG_OPEN}${path}</svg>`;
}
