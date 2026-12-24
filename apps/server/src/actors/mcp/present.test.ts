import { expect, it } from 'vitest';
import { postStatus } from './present.ts';

const STORED = {
  id: 'post_1',
  version: 1,
  title: null,
  publishSummary: 'draft',
  scheduleMode: 'manual',
  scheduleLocal: null,
  scheduleTz: null,
  destinations: [
    {
      id: 'dest_1',
      accountId: 'acct_1',
      provider: 'bluesky',
      publishType: 'post',
      state: 'draft',
      stateReason: null,
      scheduledAt: null,
      publishedAt: null,
      remoteUrl: null,
      lastErrorCode: null,
    },
  ],
};

it('reads a stored reply from before approval and nextPartAt existed', () => {
  const status = postStatus(STORED);
  expect(status.approval).toBeNull();
  expect(status.destinations[0]?.nextPartAt).toBeNull();
});
