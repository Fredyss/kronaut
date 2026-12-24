import {
  type BrandImageRequest,
  drawBrandImage,
  ImageWorkerLateError,
  ImageWorkersBusyError,
} from '@kronaut/media';
import { describe, expect, it, vi } from 'vitest';
import { draw } from './problems.ts';

vi.mock('@kronaut/media', async (original) => ({
  ...(await original<typeof import('@kronaut/media')>()),
  drawBrandImage: vi.fn(),
}));

describe('draw', () => {
  it.each([
    ['a drawing past its time limit', new ImageWorkerLateError(), ['took_too_long']],
    ['a full queue', new ImageWorkersBusyError(), []],
  ])('tells %s apart, so only a full queue is asked again', async (_name, error, codes) => {
    vi.mocked(drawBrandImage).mockRejectedValueOnce(error);
    const refused = await draw({} as BrandImageRequest).catch((reason: unknown) => reason);
    expect(refused).toMatchObject({ code: 'unavailable' });
    const { details = [] } = refused as { details?: readonly { code: string }[] };
    expect(details.map(({ code }) => code)).toEqual(codes);
  });
});
