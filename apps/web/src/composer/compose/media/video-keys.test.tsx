// @vitest-environment happy-dom
import type { MediaVideoUploadResponse } from '@kronaut/sdk';
import { useApiClient } from '../../../base/api/client.ts';
import { writeContract } from '../../../base/api/testing.tsx';
import { useWriteKey } from '../../../base/api/write-key.ts';
import { sendMark } from './use-video.ts';
import { complete, create, type VideoJob } from './video-upload.ts';

const signal = new AbortController().signal;
const refuseWait = () => Promise.reject(new Error('no in-call retry'));
const job = {
  file: new File(['x'], 'a.mp4', { type: 'video/mp4' }),
  aiGenerated: () => false,
  signal,
} as VideoJob;
const upload = { media: { id: 'md_1' } } as MediaVideoUploadResponse;

function useApi() {
  return { client: useApiClient(), workspaceId: 'ws_1', wait: refuseWait };
}

writeContract(
  () => {
    const api = useApi();
    const key = useWriteKey('create');
    return () => create(api, job, key);
  },
  { kind: 'create', input: undefined },
);
writeContract(
  () => {
    const api = useApi();
    const key = useWriteKey('create');
    return () => complete(api, upload, signal, key);
  },
  { kind: 'create', input: undefined },
);
writeContract(
  () => {
    const api = useApi();
    const key = useWriteKey('replace');
    return () => sendMark(api, 'md_1', signal, key);
  },
  { kind: 'replace', input: undefined },
);
