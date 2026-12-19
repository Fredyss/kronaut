import { manifests } from '@kronaut/providers/manifests';
import { describe, expect, it } from 'vitest';
import { metaCallbackUrls, takesMetaCallbacks } from './meta-callbacks.ts';

describe('Meta lifecycle callbacks', () => {
  it('belong to the providers whose app Meta registers, read from their registration', () => {
    const ids = manifests.map(({ id }) => id).filter(takesMetaCallbacks);
    expect(ids).toEqual(['facebook', 'instagram', 'threads']);
  });

  it('are full URLs on the public base, built from the paths the routes register', () => {
    expect(metaCallbackUrls('threads', 'https://kronaut.example.test/sub/')).toEqual({
      deauthorizeUrl: 'https://kronaut.example.test/v1/meta/threads/deauthorize',
      deletionUrl: 'https://kronaut.example.test/v1/meta/threads/deletion',
    });
    expect(metaCallbackUrls('x_com', 'https://kronaut.example.test')).toBeNull();
  });
});
