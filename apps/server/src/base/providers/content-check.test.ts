import { type DraftItem, type IssueCode, validate } from '@kronaut/compose';
import type { PostTypeSpec, ProviderManifest, ProviderRuntime } from '@kronaut/core';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { describe, expect, it } from 'vitest';
import { LEFT_TO_PUBLISH } from './left-to-publish.ts';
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

function codesOf({ manifest, spec }: Target, items: readonly DraftItem[]): IssueCode[] {
  return validate(manifest, spec.id, items, CAPABILITIES).map(({ code }) => code);
}

function casesFor(target: Target, takes: (codes: readonly IssueCode[]) => boolean): DraftItem[] {
  const { spec } = target;
  const sets = mediaFor(spec);
  const main = sets
    .map((media): DraftItem => ({ role: 'main', text: 'Hello', media }))
    .find((item) => codesOf(target, [item]).length === 0);
  if (main === undefined) throw new Error(`${spec.id} accepts nothing`);
  const contents = [
    ...textsFor(spec).flatMap((text) => [[], main.media].map((media) => ({ text, media }))),
    ...sets.flatMap((media) => ['', 'Hello'].map((text) => ({ text, media }))),
  ];
  return rolesOf(spec)
    .flatMap((role) => contents.map((content): DraftItem => ({ role, ...content })))
    .filter((item) => takes(codesOf(target, item.role === 'main' ? [item] : [main, item])));
}

describe('the content check before scheduling', () => {
  it.each(TYPES)(
    'lets nothing through that %s refuses when it publishes',
    async (_name, target) => {
      const { manifest, runtime, spec } = target;
      const refused: string[] = [];
      const cases = casesFor(target, (codes) => codes.length === 0);
      for (const item of cases) {
        const code = await refusalBeforeSending(manifest, runtime, spec.id, item);
        if (code !== null) refused.push(`${code}: ${JSON.stringify(item).slice(0, 200)}`);
      }
      expect(refused).toEqual([]);
      expect(cases.length).toBeGreaterThan(10);
    },
  );
});

describe('what the claim leaves to the publish step', () => {
  const isLeft = (codes: readonly IssueCode[]) =>
    codes.length > 0 && codes.every((code) => LEFT_TO_PUBLISH.has(code));
  // Bluesky takes a text of spaces.
  const isSpaces = ({ text }: DraftItem) => text !== '' && text.trim() === '';

  it.each(TYPES)('is refused by %s itself before it sends anything', async (_name, target) => {
    const { manifest, runtime, spec } = target;
    const sent: string[] = [];
    for (const item of casesFor(target, isLeft)) {
      if (isSpaces(item)) continue;
      const code = await refusalBeforeSending(manifest, runtime, spec.id, item);
      if (code === null) sent.push(JSON.stringify(item).slice(0, 200));
    }
    expect(sent).toEqual([]);
  });

  it('holds only codes that a network has a rule for', () => {
    const seen = new Set<IssueCode>();
    for (const [, target] of TYPES) {
      casesFor(target, (codes) => {
        for (const code of codes) seen.add(code);
        return false;
      });
    }
    expect([...LEFT_TO_PUBLISH].filter((code) => !seen.has(code))).toEqual([]);
  });
});
