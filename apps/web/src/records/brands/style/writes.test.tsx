// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../../base/api/testing.tsx';
import { bodyOf, draftFrom } from './draft.ts';
import { CATALOGUE, STYLE } from './testing.tsx';
import { useAddLogo, useSaveStyle } from './writes.ts';

const BRAND = { workspaceId: 'ws_1', brandId: 'brand_a' };
const save = () => useSaveStyle(BRAND, () => undefined).mutateAsync;
const body = bodyOf(draftFrom(STYLE, CATALOGUE));

writeContract(save, { kind: 'replace', input: body });
writeContract(() => useAddLogo(BRAND, () => undefined).mutateAsync, {
  kind: 'create',
  input: { place: 'onLight', dataBase64: 'AAAA' },
});

refreshContract(save, body, ['brand-styles', 'ws_1']);
