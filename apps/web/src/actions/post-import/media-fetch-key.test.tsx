// @vitest-environment happy-dom
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { writeContract } from '../../base/api/testing.tsx';
import type { WriteKey } from '../../base/api/write-key.ts';
import { fetchAll, type MediaResult } from './media-fetch.ts';

const signal = new AbortController().signal;
const READY = {
  id: 'md_1',
  kind: 'image',
  mime: 'image/png',
  bytes: 1,
  state: 'ready',
  rejectedReason: null,
  duplicateOf: null,
};

writeContract(
  () => {
    const client = useApiClient();
    const [keys] = useState(() => new Map<string, WriteKey>());
    const api = { client, workspaceId: 'ws_1', wait: () => Promise.reject(new Error('no retry')) };
    return () =>
      fetchAll(
        {
          api,
          urls: ['https://a.test/1.png'],
          keys,
          store: new Map<string, MediaResult>(),
          signal,
        },
        () => undefined,
      );
  },
  {
    kind: 'create',
    input: undefined,
    success: () =>
      Response.json({ id: 'imp_1', state: 'done', error: null, media: READY }, { status: 202 }),
  },
);
