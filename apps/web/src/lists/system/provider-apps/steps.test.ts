import { describe, expect, it } from 'vitest';
import { guideSteps } from './steps.ts';
import { INSTAGRAM_APP, INSTAGRAM_STEPS, providerApp, X_APP, X_STEPS } from './testing.tsx';

describe('guideSteps', () => {
  it('gives the six Instagram steps with the Meta callbacks in step 4', () => {
    expect(guideSteps(INSTAGRAM_APP)).toEqual(INSTAGRAM_STEPS);
  });

  it('puts whatever callback URLs the server sends into the Instagram step 4', () => {
    const steps = guideSteps({
      provider: 'instagram',
      deauthorizeUrl: 'https://other.example.test:8443/v1/meta/instagram/deauthorize',
      deletionUrl: 'https://other.example.test:8443/v1/meta/instagram/deletion',
    });
    expect(steps?.[3]).toBe(
      'Look at the next two fields first. If they already hold another service\'s addresses, use a different app, because replacing them cuts that service off from Meta\'s requests. Otherwise set the "Deauthorize callback URL" to https://other.example.test:8443/v1/meta/instagram/deauthorize and the "Data deletion request URL" to https://other.example.test:8443/v1/meta/instagram/deletion, then save.',
    );
  });

  it('leaves out the Meta callback steps when the server sends none', () => {
    const steps = guideSteps({ provider: 'facebook', deauthorizeUrl: null, deletionUrl: null });
    expect(steps).toHaveLength(4);
    expect(steps?.join(' ')).not.toContain('/v1/meta/');
  });

  it('gives the three X steps', () => {
    expect(guideSteps(X_APP)).toEqual(X_STEPS);
  });

  for (const provider of ['x', 'Instagram', '', 'constructor']) {
    it(`has no steps for "${provider}"`, () => {
      expect(guideSteps(providerApp(provider, 'none'))).toBeNull();
    });
  }
});
