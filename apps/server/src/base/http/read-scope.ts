import type {
  AccessScope,
  Action,
  PERSON_READS,
  READ_SCOPES,
  Resource,
  ScopeUnit,
} from '@kronaut/core';

export type ReadAction = (typeof READ_SCOPES)[number] | (typeof PERSON_READS)[number];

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

export interface ReadScope {
  filter(): AccessScope | null;
  refuse(error: () => Error): void;
  entryGate(): void;
}

export function issueReadScope(scope: AccessScope | null, ledger: ReadLedger): ReadScope {
  let used = false;
  ledger.unusedReads += 1;
  const use = () => {
    if (used) return;
    used = true;
    ledger.unusedReads -= 1;
  };
  return {
    filter() {
      use();
      return scope;
    },
    refuse(error) {
      use();
      if (scope !== null) throw error();
    },
    entryGate() {
      use();
    },
  };
}
