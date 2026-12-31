import { createApiClient } from '@kronaut/sdk';
import { beforeEach, expect, it, vi } from 'vitest';
import { freshPatience } from '../../../base/api/when-free.ts';
import { type UploadCache, uploadMedia } from './submit-media.ts';
import { input } from './testing.ts';

const waits = vi.hoisted((): number[] => []);

vi.mock('../../../base/api/retry.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../base/api/retry.ts')>()),
  sleep: async (ms: number) => {
    waits.push(ms);
  },
}));

beforeEach(() => {
  waits.length = 0;
});

function refused(status: number, code: string, headers: Record<string, string> = {}) {
  return Response.json({ error: { code, message: '' } }, { status, headers });
}

function uploading(answer: (attempt: number) => Response, count = 1) {
  const keys: (string | null)[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (raw) => {
      keys.push((raw as Request).headers.get('Idempotency-Key'));
      return answer(keys.length);
    },
  });
  const { content } = input('Hello');
  const file = new File(['image'], 'cat.png', { type: 'image/png' });
  const images = Array.from({ length: count }, (_, index) => ({
    id: index === 0 ? 'local' : `local_${index}`,
    file,
    altText: '',
    aiGenerated: false,
  }));
  const uploads: UploadCache = new Map();
  const send = () => {
    const target = { client, workspaceId: 'ws_1', uploads, patience: freshPatience() };
    return uploadMedia(target, input('Hello', { content: { ...content, images } }), []);
  };
  return { keys, send };
}

const stored = () => Response.json({ id: 'media_1', aiGenerated: false }, { status: 201 });

it('waits and resends an image with the same key while the server is busy', async () => {
  const { keys, send } = uploading((attempt) =>
    attempt < 3 ? refused(503, 'unavailable') : stored(),
  );
  expect(await send()).toEqual(new Map([['local', 'media_1']]));
  expect(waits).toEqual([5000, 5000]);
  expect(keys).toHaveLength(3);
  expect(new Set(keys).size).toBe(1);
});

it('waits as long as the server asks', async () => {
  const { send } = uploading((attempt) =>
    attempt === 1 ? refused(503, 'unavailable', { 'Retry-After': '7' }) : stored(),
  );
  await send();
  expect(waits).toEqual([7000]);
});

it('waits at least a second when the server asks for none', async () => {
  const { keys, send } = uploading(() => refused(503, 'unavailable', { 'Retry-After': '0' }));
  await expect(send()).rejects.toMatchObject({ step: 'upload' });
  expect(waits).toEqual(Array.from({ length: 20 }, () => 1000));
  expect(keys).toHaveLength(21);
});

it('gives up at once when the server asks for more than a save may wait', async () => {
  const { keys, send } = uploading(() => refused(503, 'unavailable', { 'Retry-After': '21' }));
  await expect(send()).rejects.toMatchObject({ step: 'upload' });
  expect(keys).toHaveLength(1);
  expect(waits).toEqual([]);
});

it('shares one waiting time between all images of a save', async () => {
  const { keys, send } = uploading(
    (attempt) => (attempt % 4 === 0 ? stored() : refused(503, 'unavailable')),
    3,
  );
  await expect(send()).rejects.toMatchObject({ step: 'upload', image: { index: 1 } });
  expect(waits).toEqual([5000, 5000, 5000, 5000]);
  expect(keys).toHaveLength(6);
});

it('starts the next save with the full waiting time', async () => {
  const { send } = uploading((attempt) => (attempt <= 7 ? refused(503, 'unavailable') : stored()));
  await expect(send()).rejects.toMatchObject({ step: 'upload' });
  await send();
  expect(waits).toHaveLength(6);
});

it('gives up after 20 seconds of waiting and keeps the key for the next save', async () => {
  const { keys, send } = uploading((attempt) =>
    attempt <= 5 ? refused(503, 'unavailable') : stored(),
  );
  await expect(send()).rejects.toMatchObject({ step: 'upload', cause: { code: 'unavailable' } });
  expect(keys).toHaveLength(5);
  await send();
  expect(new Set(keys).size).toBe(1);
});

it.each([
  [415, 'unsupported_media_type'],
  [409, 'conflict'],
  [500, 'internal'],
])('sends an image once when the answer is %s', async (status, code) => {
  const { keys, send } = uploading(() => refused(status, code));
  await expect(send()).rejects.toMatchObject({ step: 'upload', cause: { status } });
  expect(keys).toHaveLength(1);
  expect(waits).toEqual([]);
});
