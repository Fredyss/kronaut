import { expect, it } from 'vitest';
import { verifiedHost } from './clients.ts';

it('names the host of a metadata document, and none for an app that registered itself', () => {
  const clientId = 'https://agent.example.test/client.json';
  expect(verifiedHost({ clientId, registration: 'metadata_document' })).toBe('agent.example.test');
  expect(verifiedHost({ clientId: 'kc_1', registration: 'dynamic' })).toBeNull();
});
