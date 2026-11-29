import { describe, expect, it } from 'vitest';
import { conformanceProblems } from './_kit/conformance.ts';
import { scriptedHttp, testBaseContext } from './_kit/testing.ts';
import { manifests } from './manifests.ts';
import { runtimes } from './runtime.ts';

const CONNECT_INPUT = {
  app: {
    clientId: 'client-1',
    clientSecret: 'secret-1',
    publicBaseUrl: 'https://kronaut.example.test/',
  },
  redirectUri: 'https://kronaut.example.test/v1/oauth/callback',
  state: 'state-1',
};

describe('provider registry', () => {
  it('pairs every manifest with exactly one runtime', () => {
    const ids = (list: readonly { id: string }[]) => list.map((entry) => entry.id).sort();
    expect(ids(runtimes)).toEqual(ids(manifests));
    expect(new Set(ids(manifests)).size).toBe(manifests.length);
  });

  it('passes the conformance checks for every provider', () => {
    const problems = Object.fromEntries(
      manifests.map((manifest) => {
        const runtime = runtimes.find((entry) => entry.id === manifest.id);
        return [manifest.id, runtime ? conformanceProblems(manifest, runtime) : ['no runtime']];
      }),
    );
    for (const list of Object.values(problems)) expect(list).toEqual([]);
  });

  it('marks only pinterest as manual-only', () => {
    const manualOnly = manifests.filter((manifest) => manifest.manualOnly === true);
    expect(manualOnly.map((manifest) => manifest.id)).toEqual(['pinterest']);
  });

  it('marks only x_com as no-repeats, duplicate-text warning and workspace apps', () => {
    const ids = (flag: 'noRepeats' | 'warnDuplicateText' | 'workspaceApps') =>
      manifests.filter((manifest) => manifest[flag] === true).map((manifest) => manifest.id);
    expect(ids('noRepeats')).toEqual(['x_com']);
    expect(ids('warnDuplicateText')).toEqual(['x_com']);
    expect(ids('workspaceApps')).toEqual(['x_com']);
  });

  it('declares setup caveats only for instagram and x_com', () => {
    const declared = manifests
      .filter((manifest) => manifest.setupCaveats !== undefined)
      .map((manifest) => [manifest.id, manifest.setupCaveats]);
    expect(declared).toEqual([
      [
        'instagram',
        [
          { kind: 'login_availability', checked: '2026-10-23' },
          { kind: 'app_review', checked: '2026-10-23' },
          { kind: 'business_verification', checked: '2026-10-23' },
        ],
      ],
      ['x_com', [{ kind: 'paid_usage', checked: '2026-11-23' }]],
    ]);
  });

  it('declares auth scopes only for instagram and x_com', () => {
    const declared = manifests
      .filter((manifest) => manifest.auth.scopes !== undefined)
      .map((manifest) => [manifest.id, manifest.auth.scopes]);
    expect(declared).toEqual([
      [
        'instagram',
        [
          'instagram_business_basic',
          'instagram_business_content_publish',
          'instagram_business_manage_comments',
          'instagram_business_manage_insights',
        ],
      ],
      ['x_com', ['tweet.read', 'tweet.write', 'users.read', 'media.write', 'offline.access']],
    ]);
  });

  it('asks for exactly the declared auth scopes in the consent URL', async () => {
    const declaring = manifests.filter((manifest) => manifest.auth.scopes !== undefined);
    expect(declaring.map((manifest) => manifest.id)).toEqual(['instagram', 'x_com']);
    for (const manifest of declaring) {
      const runtime = runtimes.find((entry) => entry.id === manifest.id);
      if (runtime === undefined) throw new Error(`no runtime for ${manifest.id}`);
      const { authorizationUrl } = await runtime.connectStart(
        testBaseContext(scriptedHttp([])),
        CONNECT_INPUT,
      );
      const scope = new URL(authorizationUrl).searchParams.get('scope') ?? '';
      expect(scope.split(/[ ,]+/)).toEqual(manifest.auth.scopes);
    }
  });
});
