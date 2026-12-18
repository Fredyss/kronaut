// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useAssetActions } from './use-asset-actions.ts';

const actions = () => useAssetActions('ws_1', 'md_1', () => undefined);

writeContract(() => actions().alt.mutateAsync, { kind: 'replace', input: 'A cat' });
writeContract(() => actions().clearAi.mutateAsync, { kind: 'replace', input: undefined });
writeContract(() => actions().remove.mutateAsync, { kind: 'delete', input: undefined });

refreshContract(() => actions().alt.mutateAsync, 'A cat', ['media', 'ws_1']);
refreshContract(() => actions().clearAi.mutateAsync, undefined, ['media', 'ws_1']);
refreshContract(() => actions().remove.mutateAsync, undefined, ['media', 'ws_1']);
