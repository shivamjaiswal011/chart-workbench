import type { CatalogueHost } from '../host-contract';
import type { Workspace as Remembered } from './workspace-memory';
import { opened } from './workspace-state';

/** The workbench with nothing remembered: one chart on the host's opening security. */
function fresh(host: CatalogueHost): Remembered {
  const cell = { security: host.startWith, timeframe: null, indicators: null };
  const arrangement = { grid: 'one' as const, cells: [cell], active: 0 };
  return { arrangement, layouts: [], current: null, links: null };
}

/** What opens: the host's opening arrangement over what is remembered (rule 23), or the remembered one. */
export function openingState(remembered: Remembered | null, host: CatalogueHost): Remembered {
  if (!host.opens) return remembered ?? fresh(host);
  const arrangement = opened(host.opens, remembered?.arrangement ?? null);
  return { ...(remembered ?? fresh(host)), arrangement, current: null };
}
