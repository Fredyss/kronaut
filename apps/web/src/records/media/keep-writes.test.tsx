// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useKeep } from './keep-writes.ts';

const MEDIA = ['media', 'ws_1'];
const POSTS = ['posts', 'ws_1'];
const keep = () => useKeep('ws_1').keep.mutateAsync;
const unkeep = () => useKeep('ws_1').unkeep.mutateAsync;

writeContract(keep, { kind: 'replace', input: 'media_1' });
refreshContract(keep, 'media_1', MEDIA);
refreshContract(keep, 'media_1', POSTS);

writeContract(unkeep, { kind: 'replace', input: 'media_1' });
refreshContract(unkeep, 'media_1', MEDIA);
refreshContract(unkeep, 'media_1', POSTS);
