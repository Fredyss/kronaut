import type { HttpClient } from '@kronaut/egress';
import type { NetworkDeps } from '../../broker-steps/network/deps.ts';
import type { Alive } from './alive.ts';
import type { MediaFiles } from './media.ts';

export interface PublishRunDeps extends NetworkDeps {
  readonly alive: Alive;
  readonly files: MediaFiles;
  readonly shortLinks: { readonly http: HttpClient; readonly budgetMs?: number | undefined };
  readonly workerId: string;
  // Aborts when the broker is told to stop. A run ends there unless a send has started.
  readonly stopping: AbortSignal;
}
