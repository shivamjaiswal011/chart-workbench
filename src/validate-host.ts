import { ChartInputError } from './chart-input-error';
import type { CatalogueHost, FixedHost, Host, OpeningArrangement } from './host-contract';
import { CELL_COUNT, GRIDS } from './workspace/workspace-state';

/** Whether the host gives one chart (a fixed host) rather than a catalogue of securities. */
export function isFixedHost(host: Host): host is FixedHost {
  return 'chart' in host;
}

function assertSecurities(host: CatalogueHost): void {
  if (!Array.isArray(host.securities) || host.securities.length === 0) {
    throw new ChartInputError('securities must hold at least one security');
  }
  const ids = new Set<string>();
  host.securities.forEach((security, index) => {
    const isNamed = typeof security?.id === 'string' && typeof security.name === 'string';
    if (!isNamed) throw new ChartInputError(`securities[${index}] must have an id and a name`);
    if (ids.has(security.id))
      throw new ChartInputError(`securities has two entries with the id "${security.id}"`);
    ids.add(security.id);
  });
  if (!ids.has(host.startWith))
    throw new ChartInputError(`startWith "${host.startWith}" is not one of securities`);
}

const isSwitch = (value: unknown) => typeof value === 'boolean';

/** The opening arrangement's grid, one listed security per cell, and two switches (rule 23). */
function assertOpens(opens: OpeningArrangement, listed: Set<string>): void {
  if (!GRIDS.includes(opens.grid))
    throw new ChartInputError(`opens.grid "${opens.grid}" is unknown`);
  const { securities } = opens;
  if (!Array.isArray(securities) || securities.length !== CELL_COUNT[opens.grid])
    throw new ChartInputError(`opens.securities must name ${CELL_COUNT[opens.grid]} securities`);
  const unlisted = securities.find((id) => !listed.has(id));
  if (unlisted !== undefined)
    throw new ChartInputError(`opens.securities "${unlisted}" is not one of securities`);
  if (!isSwitch(opens.links?.timeframe) || !isSwitch(opens.links?.zoom))
    throw new ChartInputError('opens.links must give timeframe and zoom as true or false');
}

function assertHeight(host: CatalogueHost): void {
  if (host.height === undefined || host.height === 'fill') return;
  throw new ChartInputError(
    `height "${String(host.height)}" is unknown: leave it out or give "fill"`,
  );
}

/**
 * Throws a ChartInputError when the host is neither kind or both (host contract, rule 4), or a
 * catalogue whose list, `load` or `opens` can't be used. A fixed host's chart is checked where it is drawn.
 */
export function assertHostKind(host: Host): void {
  const hasChart = host !== null && typeof host === 'object' && 'chart' in host;
  const hasCatalogue = host !== null && typeof host === 'object' && 'securities' in host;
  if (hasChart === hasCatalogue) {
    throw new ChartInputError(
      'a host gives either `chart`, or `securities` with `load` and `startWith`',
    );
  }
  if (hasChart) return;
  const catalogue = host as CatalogueHost;
  if (typeof catalogue.load !== 'function') throw new ChartInputError('load must be a function');
  assertHeight(catalogue);
  assertSecurities(catalogue);
  if (catalogue.opens !== undefined)
    assertOpens(catalogue.opens, new Set(catalogue.securities.map((each) => each.id)));
}
