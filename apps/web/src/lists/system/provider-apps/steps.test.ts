import { describe, expect, it } from 'vitest';
import { guideSteps } from './steps.ts';
import { INSTAGRAM_STEPS, X_STEPS } from './testing.ts';

const ORIGIN = 'https://kronaut.example.test';

describe('guideSteps', () => {
  it('gives the six Instagram steps with the origin in step 4', () => {
    expect(guideSteps('instagram', ORIGIN)).toEqual(INSTAGRAM_STEPS);
  });

  it('puts whatever origin it is given into the Instagram step 4', () => {
    const steps = guideSteps('instagram', 'https://other.example.test:8443');
    expect(steps?.[3]).toBe(
      'In the same settings, set the deauthorize callback URL to https://other.example.test:8443/v1/meta/instagram/deauthorize and the data deletion request URL to https://other.example.test:8443/v1/meta/instagram/deletion.',
    );
  });

  it('gives the three X steps', () => {
    expect(guideSteps('x_com', ORIGIN)).toEqual(X_STEPS);
  });

  for (const provider of ['bluesky', 'youtube', 'facebook', 'threads', 'x', 'Instagram', '']) {
    it(`has no steps for "${provider}"`, () => {
      expect(guideSteps(provider, ORIGIN)).toBeNull();
    });
  }
});
