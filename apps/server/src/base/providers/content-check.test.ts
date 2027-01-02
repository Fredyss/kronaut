import { type DraftItem, validate } from '@kronaut/compose';
import type { PostTypeSpec, ProviderManifest, ProviderRuntime } from '@kronaut/core';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { describe, expect, it } from 'vitest';
import { mediaFor, refusalBeforeSending, rolesOf, textsFor } from './testing.ts';

const CAPABILITIES = { replies: true, comments: true };

const TYPES = manifests.flatMap((manifest) => {
  const runtime = runtimes.find(({ id }) => id === manifest.id);
  if (runtime === undefined) throw new Error(`no runtime for ${manifest.id}`);
  return manifest.postTypes
    .filter(({ delivery }) => delivery === 'api')
    .map((spec) => [`${manifest.id} ${spec.id}`, { manifest, runtime, spec }] as const);
});

interface Target {
  readonly manifest: ProviderManifest;
  readonly runtime: ProviderRuntime;
  readonly spec: PostTypeSpec;
}

function accepted({ manifest, spec }: Target, items: readonly DraftItem[]): boolean {
  return validate(manifest, spec.id, items, CAPABILITIES).length === 0;
}

function casesFor(target: Target): DraftItem[] {
  const { spec } = target;
  const sets = mediaFor(spec);
  const main = sets
    .map((media): DraftItem => ({ role: 'main', text: 'Hello', media }))
    .find((item) => accepted(target, [item]));
  if (main === undefined) throw new Error(`${spec.id} accepts nothing`);
  const contents = [
    ...textsFor(spec).flatMap((text) => [[], main.media].map((media) => ({ text, media }))),
    ...sets.flatMap((media) => ['', 'Hello'].map((text) => ({ text, media }))),
  ];
  return rolesOf(spec)
    .flatMap((role) => contents.map((content): DraftItem => ({ role, ...content })))
    .filter((item) => accepted(target, item.role === 'main' ? [item] : [main, item]));
}

describe('the content check before scheduling', () => {
  it.each(TYPES)(
    'lets nothing through that %s refuses when it publishes',
    async (_name, target) => {
      const { manifest, runtime, spec } = target;
      const refused: string[] = [];
      const cases = casesFor(target);
      for (const item of cases) {
        const code = await refusalBeforeSending(manifest, runtime, spec.id, item);
        if (code !== null) refused.push(`${code}: ${JSON.stringify(item).slice(0, 200)}`);
      }
      expect(refused).toEqual([]);
      expect(cases.length).toBeGreaterThan(10);
    },
  );
});
