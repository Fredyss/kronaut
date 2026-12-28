import { ImageWorkerLateError, ImageWorkersBusyError, prepareLogo } from '@kronaut/media';
import { expect, it, vi } from 'vitest';
import type { HttpError } from '../../../base/http/errors.ts';
import { drawableLogo } from './logos.ts';

vi.mock('@kronaut/media', async (original) => ({
  ...(await original<typeof import('@kronaut/media')>()),
  prepareLogo: vi.fn(),
}));

it.each([
  ['a logo past its time limit', new ImageWorkerLateError(), ['took_too_long']],
  ['a full queue', new ImageWorkersBusyError(), []],
])('tells %s apart, so only a full queue is asked again', async (_name, error, codes) => {
  vi.mocked(prepareLogo).mockRejectedValueOnce(error);
  const refused = await drawableLogo(new Uint8Array(1)).catch((reason: unknown) => reason);
  expect(refused).toMatchObject({ code: 'unavailable' });
  const { details = [] } = refused as HttpError;
  expect(details.map(({ code }) => code)).toEqual(codes);
});
