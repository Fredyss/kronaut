import type {
  ChatRuntime,
  ProviderManifest,
  ProviderRuntime,
  RedirectAuth,
  SetupCaveatKind,
} from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { conformanceProblems } from './conformance.ts';

const MANIFEST: ProviderManifest & { readonly auth: RedirectAuth } = {
  id: 'example',
  apiVersion: { version: '1' },
  availability: { state: 'experimental' },
  auth: {
    connect: 'redirect',
    kind: 'oauth',
    refresh: 'rotating',
    warnLeadMs: 0,
    scopes: ['read'],
  },
  registration: { kind: 'metadata_url', document: 'client.json' },
  postTypes: [
    {
      id: 'post',
      delivery: 'api',
      steps: [
        { id: 'upload', effect: 'private' },
        { id: 'create', effect: 'public' },
      ],
      text: [{ counting: 'graphemes', max: 10 }],
      media: {
        minCount: 0,
        maxCount: 1,
        mixed: false,
        altText: { supported: false, required: false, maxLength: 0 },
        aiLabel: false,
      },
    },
  ],
  settings: z.object({ lang: z.string().default('en') }),
  cost: { model: 'free' },
  verify: { mode: 'deterministic_id', windowMs: 60_000 },
  rateLimits: [],
  concurrency: 1,
  preview: 'short-feed',
  capabilities: { analytics: false, delete: false },
  egressHosts: ['api.example.test'],
};

const unused = () => Promise.reject(new Error('unused'));

const RUNTIME: ProviderRuntime = {
  id: 'example',
  parseCredentials: (value) => value,
  connectStart: unused,
  connectFinish: unused,
  refresh: unused,
  publish: unused,
  verify: unused,
};

describe('conformanceProblems', () => {
  it('accepts a consistent provider', () => {
    expect(conformanceProblems(MANIFEST, RUNTIME)).toEqual([]);
    const weekly = { ...MANIFEST, analytics: { pullHours: [24, 168, 696], followersEveryDays: 7 } };
    expect(conformanceProblems(weekly, RUNTIME)).toEqual([]);
  });

  it('refuses a pull schedule that is empty, too long or not above 0', () => {
    for (const pullHours of [[], [1, 2, 3, 4, 5, 6, 7], [0, 6], [1.5]]) {
      expect(conformanceProblems({ ...MANIFEST, analytics: { pullHours } }, RUNTIME)).toEqual([
        'analytics pull hours must be 1–6 whole hours, rising from above 0',
      ]);
    }
  });

  it('reports every inconsistency', () => {
    const { refresh: _refresh, verify: _verify, ...bare } = RUNTIME;
    const [type] = MANIFEST.postTypes;
    if (type === undefined) throw new Error('fixture');
    const manifest: ProviderManifest = {
      ...MANIFEST,
      auth: {
        ...MANIFEST.auth,
        instanceScoped: true,
        connectPicker: 'kronaut',
        scopes: ['', 'a', 'a'],
      },
      egressHosts: [],
      postTypes: [
        {
          ...type,
          steps: [
            { id: 'a', effect: 'private' },
            { id: 'a', effect: 'private' },
          ],
          text: [],
          media: { ...type.media, minCount: 2 },
          analytics: { windowHours: 1 },
        },
      ],
      settings: z.object({ lang: z.string() }),
      dataRetention: { disconnectedDays: 0, lapsedDays: 30 },
      analytics: { pullHours: [24, 24], followersEveryDays: 0.5 },
      setupCaveats: [
        { kind: 'nope' as SetupCaveatKind, checked: '2026-02-30' },
        { kind: 'nope' as SetupCaveatKind, checked: '2026-02-30' },
      ],
    };
    expect(conformanceProblems(manifest, { ...bare, id: 'other' })).toEqual([
      'runtime id other ≠ example',
      'no egress hosts',
      'post: duplicate step ids',
      'post: no public step',
      'post: no text limit',
      'post: media min > max',
      'post: analytics window must cover the first pull at 24 h',
      'refresh rotating without runtime.refresh',
      'instanceScoped without runtime.registerApp',
      'a Kronaut picker needs accounts without refreshable secrets',
      'verify deterministic_id without runtime.verify',
      'analytics pull hours must be 1–6 whole hours, rising from above 0',
      'analytics follower cadence must be whole days, at least 1',
      'settings reject {}',
      'data retention days must be whole and at least 1',
      'setup caveat nope: unknown kind',
      'setup caveat nope: checked 2026-02-30 is not an ISO date',
      'setup caveat nope: unknown kind',
      'setup caveat nope: checked 2026-02-30 is not an ISO date',
      'setup caveat nope: listed twice',
      'auth scopes must be non-empty and unique',
    ]);
  });

  it('accepts known setup caveats with real dates and unique scopes', () => {
    const manifest: ProviderManifest = {
      ...MANIFEST,
      auth: { ...MANIFEST.auth, scopes: ['read', 'write'] },
      setupCaveats: [
        { kind: 'app_review', checked: '2026-10-23' },
        { kind: 'business_verification', checked: '2024-02-29' },
        { kind: 'paid_usage', checked: '2026-11-23' },
        { kind: 'test_mode_token_expiry', checked: '2026-01-01' },
        { kind: 'legal_entity', checked: '2026-12-31' },
        { kind: 'login_availability', checked: '2026-10-23' },
        { kind: 'trial_access', checked: '2026-11-30' },
      ],
    };
    expect(conformanceProblems(manifest, RUNTIME)).toEqual([]);
    expect(conformanceProblems({ ...MANIFEST, setupCaveats: [] }, RUNTIME)).toEqual([]);
  });

  it('reports an unknown setup caveat kind', () => {
    const setupCaveats = [{ kind: 'nope' as SetupCaveatKind, checked: '2026-10-23' }];
    expect(conformanceProblems({ ...MANIFEST, setupCaveats }, RUNTIME)).toEqual([
      'setup caveat nope: unknown kind',
    ]);
  });

  it('refuses a checked date that is not a real ISO calendar day', () => {
    for (const checked of [
      '2026-1-05',
      '2026-02-30',
      '2025-02-29',
      '2026-13-01',
      '2026-10-23T00:00',
    ]) {
      const setupCaveats = [{ kind: 'app_review' as const, checked }];
      expect(conformanceProblems({ ...MANIFEST, setupCaveats }, RUNTIME)).toEqual([
        `setup caveat app_review: checked ${checked} is not an ISO date`,
      ]);
    }
  });

  it('reports each repeat of a setup caveat kind, whatever its date', () => {
    const setupCaveats = [
      { kind: 'paid_usage' as const, checked: '2026-11-23' },
      { kind: 'app_review' as const, checked: '2026-10-23' },
      { kind: 'paid_usage' as const, checked: '2026-01-01' },
      { kind: 'paid_usage' as const, checked: '2026-02-30' },
    ];
    expect(conformanceProblems({ ...MANIFEST, setupCaveats }, RUNTIME)).toEqual([
      'setup caveat paid_usage: listed twice',
      'setup caveat paid_usage: checked 2026-02-30 is not an ISO date',
      'setup caveat paid_usage: listed twice',
    ]);
  });

  it('refuses auth scopes that are empty, hold an empty string or repeat', () => {
    for (const scopes of [[], [''], ['read', ''], ['read', 'read'], ['a', 'b', 'a']]) {
      const manifest = { ...MANIFEST, auth: { ...MANIFEST.auth, scopes } };
      expect(conformanceProblems(manifest, RUNTIME)).toEqual([
        'auth scopes must be non-empty and unique',
      ]);
    }
  });

  it('refuses an insights scope the connect does not ask for', () => {
    const asked = { ...MANIFEST, auth: { ...MANIFEST.auth, insightsScope: 'read' } };
    expect(conformanceProblems(asked, RUNTIME)).toEqual([]);
    const missing = { ...MANIFEST, auth: { ...MANIFEST.auth, insightsScope: 'insights' } };
    expect(conformanceProblems(missing, RUNTIME)).toEqual([
      'auth insights scope must be one of the auth scopes',
    ]);
  });

  it('ties the reading of comments to a scope, a capability and a runtime that reads', () => {
    const readAudience = async () => ({ threads: [], more: false });
    const audience = { scope: 'read', capability: 'comments' };
    const reads = { ...RUNTIME, readAudience };
    const both = 'audience needs both the manifest entry and runtime.readAudience';
    expect(conformanceProblems({ ...MANIFEST, audience }, reads)).toEqual([]);
    expect(conformanceProblems({ ...MANIFEST, audience: {} }, reads)).toEqual([]);
    expect(conformanceProblems({ ...MANIFEST, audience }, RUNTIME)).toEqual([both]);
    expect(conformanceProblems(MANIFEST, reads)).toEqual([both]);
    const unasked = { ...audience, scope: 'comments' };
    expect(conformanceProblems({ ...MANIFEST, audience: unasked }, reads)).toEqual([
      'audience scope must be one of the auth scopes',
    ]);
    expect(conformanceProblems({ ...MANIFEST, audience: { scope: 'read' } }, reads)).toEqual([
      'audience scope and capability go together',
    ]);
  });

  it('takes no time to keep comments that would empty them between two reads', () => {
    const reads = { ...RUNTIME, readAudience: async () => ({ threads: [], more: false }) };
    const problems = (keepHours: number) =>
      conformanceProblems({ ...MANIFEST, audience: { keepHours } }, reads);
    for (const keepHours of [0, 1, 2, 3, 4.5]) {
      expect(problems(keepHours)).toEqual(['audience keep hours must be whole hours, at least 4']);
    }
    expect(problems(4)).toEqual([]);
  });

  it('accepts any non-empty unique scope strings', () => {
    const scopes = ['tweet.read', 'instagram_business_basic', ' ', 'x'.repeat(500), 'A', 'a'];
    const manifest = { ...MANIFEST, auth: { ...MANIFEST.auth, scopes } };
    expect(conformanceProblems(manifest, RUNTIME)).toEqual([]);
  });

  it('requires declared auth scopes for an oauth manifest, in the scope problem slot', () => {
    const { scopes: _scopes, ...auth } = MANIFEST.auth;
    const manifest: ProviderManifest = { ...MANIFEST, auth };
    expect(conformanceProblems(manifest, RUNTIME)).toEqual(['auth scopes must be declared']);
    const setupCaveats = [{ kind: 'nope' as SetupCaveatKind, checked: '2026-10-23' }];
    expect(conformanceProblems({ ...manifest, setupCaveats }, { ...RUNTIME, id: 'other' })).toEqual(
      [
        'runtime id other ≠ example',
        'setup caveat nope: unknown kind',
        'auth scopes must be declared',
      ],
    );
  });

  it('lets a page_token or bot_token manifest leave auth scopes out', () => {
    for (const kind of ['page_token', 'bot_token'] as const) {
      const manifest: ProviderManifest = {
        ...MANIFEST,
        auth: { connect: 'redirect', kind, refresh: 'none', warnLeadMs: 0 },
      };
      expect(conformanceProblems(manifest, RUNTIME)).toEqual([]);
    }
  });

  it('pairs the chat connect path with a chat runtime, and only with one', () => {
    const chatRuntime: ChatRuntime = {
      ...RUNTIME,
      identifyBot: unused,
      connectChat: unused,
    };
    const chat: ProviderManifest = {
      ...MANIFEST,
      auth: { connect: 'chat', kind: 'bot_token', refresh: 'none', warnLeadMs: 0 },
      registration: { kind: 'bot_token' },
    };
    expect(conformanceProblems(chat, chatRuntime)).toEqual([]);
    expect(conformanceProblems(chat, RUNTIME)).toEqual(['chat connect without a chat runtime']);
    expect(conformanceProblems(MANIFEST, chatRuntime)).toEqual([
      'redirect connect with a chat runtime',
    ]);
  });

  it('refuses redirect options on a chat provider', () => {
    const chatRuntime: ChatRuntime = { ...RUNTIME, identifyBot: unused, connectChat: unused };
    for (const option of [
      { instanceScoped: true },
      { connectPicker: 'kronaut' },
      { loginHint: true },
    ] as const) {
      const auth = {
        connect: 'chat',
        kind: 'bot_token',
        refresh: 'none',
        warnLeadMs: 0,
        ...option,
      };
      const manifest = { ...MANIFEST, auth, registration: { kind: 'bot_token' } };
      expect(conformanceProblems(manifest as ProviderManifest, chatRuntime)).toContain(
        'chat connect with instanceScoped, connectPicker or loginHint',
      );
    }
  });

  it('refuses an unknown connect path', () => {
    const auth = { ...MANIFEST.auth, connect: 'popup' };
    expect(conformanceProblems({ ...MANIFEST, auth } as ProviderManifest, RUNTIME)).toEqual([
      'auth connect must be redirect or chat',
    ]);
  });

  it('requires a registration of a known kind', () => {
    const { registration: _registration, ...bare } = MANIFEST;
    expect(conformanceProblems(bare as ProviderManifest, RUNTIME)).toEqual([
      'registration must be declared',
    ]);
    const unknown = { ...MANIFEST, registration: { kind: 'carrier_pigeon' } };
    expect(conformanceProblems(unknown as ProviderManifest, RUNTIME)).toEqual([
      'registration must be declared',
    ]);
  });

  it('lets workspace apps register only with a client secret or a bot token', () => {
    const own: ProviderManifest = { ...MANIFEST, workspaceApps: true };
    expect(conformanceProblems(own, RUNTIME)).toEqual([
      'workspaceApps needs a client_secret or bot_token registration',
    ]);
    const secret: ProviderManifest = {
      ...own,
      registration: {
        kind: 'client_secret',
        clientIdLabel: 'example client id',
        clientIdPattern: /^\w+$/,
        stdin: [{ secret: 'client_secret', env: 'EXAMPLE_CLIENT_SECRET' }],
      },
    };
    expect(conformanceProblems(secret, RUNTIME)).toEqual([]);
  });
});
