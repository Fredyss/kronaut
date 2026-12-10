import type { AccessScope, Action, READ_SCOPES, Resource, ScopeUnit } from '@kronaut/core';

export type ReadAction = (typeof READ_SCOPES)[number];

export type NarrowedResource =
  | (Resource & { readonly postId: string })
  | (Resource & { readonly units: readonly [ScopeUnit, ...ScopeUnit[]] });

export type ResourceFor<A extends Action> = [A] extends [Exclude<Action, ReadAction>]
  ? Resource
  : NarrowedResource;

export function narrowed(resource: Resource): NarrowedResource | null {
  const [first, ...rest] = resource.units ?? [];
  if (first !== undefined) return { ...resource, units: [first, ...rest] };
  return resource.postId === undefined ? null : { ...resource, postId: resource.postId };
}

export interface ReadLedger {
  unusedReads: number;
}

export class ReadScope {
  readonly #scope: AccessScope | null;
  readonly #ledger: ReadLedger;
  #used = false;

  constructor(scope: AccessScope | null, ledger: ReadLedger) {
    this.#scope = scope;
    this.#ledger = ledger;
    ledger.unusedReads += 1;
  }

  #use(): void {
    if (this.#used) return;
    this.#used = true;
    this.#ledger.unusedReads -= 1;
  }

  filter(): AccessScope | null {
    this.#use();
    return this.#scope;
  }

  refuse(error: () => Error): void {
    this.#use();
    if (this.#scope !== null) throw error();
  }

  entryGate(): void {
    this.#use();
  }
}
