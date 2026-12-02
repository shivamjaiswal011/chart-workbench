import type { ChartInput } from '../host-contract';

/** How many loaded inputs are kept for the life of the page (rule 5). */
export const KEPT_INPUTS = 8;

/** The loaded inputs kept for the page, by security id. */
export type KeptInputs = Map<string, ChartInput>;

/** How a request for a security ended. */
export type LoadOutcome =
  | { status: 'loaded'; input: ChartInput }
  | { status: 'failed'; message: string }
  /** The reader has asked for another security since: this answer is dropped (rule 4). */
  | { status: 'stale' };

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * One cell's requests for securities: only the latest request's answer counts, and loaded
 * inputs are kept, the least recently shown dropped first.
 */
export class SecurityLoads {
  private latestRequest = 0;

  /**
   * `kept` may be shared by the cells of a grid, so a security one cell loaded shows at once in
   * another. Its insertion order is recency: the first key is the least recently shown.
   */
  constructor(
    private readonly load: (securityId: string) => Promise<ChartInput>,
    private readonly kept: KeptInputs = new Map(),
  ) {}

  async request(securityId: string): Promise<LoadOutcome> {
    const request = ++this.latestRequest;
    const outcome = await this.loadOrKept(securityId);
    if (request !== this.latestRequest) return { status: 'stale' };
    if (outcome.status === 'loaded') this.keep(securityId, outcome.input);
    return outcome;
  }

  private async loadOrKept(securityId: string): Promise<LoadOutcome> {
    const kept = this.kept.get(securityId);
    if (kept) return { status: 'loaded', input: kept };
    try {
      return { status: 'loaded', input: await this.load(securityId) };
    } catch (error) {
      return { status: 'failed', message: messageOf(error) };
    }
  }

  /** Keeps the input as the most recently shown, dropping the least recent beyond the limit. */
  private keep(securityId: string, input: ChartInput): void {
    this.kept.delete(securityId);
    this.kept.set(securityId, input);
    const [leastRecent] = this.kept.keys();
    if (this.kept.size > KEPT_INPUTS && leastRecent !== undefined) this.kept.delete(leastRecent);
  }
}
