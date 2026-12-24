// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../../base/api/testing.tsx';
import type { ImageBody } from './draft.ts';
import { useMakeImage, useUploadPhoto } from './writes.ts';

const BODY: ImageBody = {
  brandId: 'brand_a',
  layout: 'headline',
  format: 'square',
  texts: { headline: 'Hi' },
};
const make = () => useMakeImage('ws_1', () => undefined).mutateAsync;
const upload = () => useUploadPhoto('ws_1', () => undefined).mutateAsync;

writeContract(make, { kind: 'create', input: BODY });
writeContract(upload, { kind: 'create', input: { dataBase64: 'AAAA' } });

refreshContract(make, BODY, ['media', 'ws_1']);
refreshContract(upload, { dataBase64: 'AAAA' }, ['media', 'ws_1']);
