import { expect, it } from 'vitest';
import { channelList, postStatus } from './present.ts';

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

const DOC = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }],
};
const CHANNEL = {
  id: 'ch_1',
  handle: 'A server',
  displayName: 'news',
  profileUrl: 'https://social.example/@a b',
  signature: { id: 'st_1', name: 'Sig', doc: DOC },
  settingOptions: { board: [{ value: 'b_1', label: 'Cats' }] },
  lastErrorCode: null,
};

it('INJ-02 marks every text in a channel that somebody else wrote or pasted', () => {
  const { items } = channelList({ items: [CHANNEL] });
  expect(items).toEqual([
    {
      id: 'ch_1',
      handle: { untrusted: true, source: 'provider', text: 'A server' },
      displayName: { untrusted: true, source: 'provider', text: 'news' },
      profileUrl: 'https://social.example/@a%20b',
      signature: {
        id: 'st_1',
        name: { untrusted: true, source: 'post', text: 'Sig' },
        text: { untrusted: true, source: 'post', text: 'Hi' },
      },
      settingOptions: {
        board: [{ value: 'b_1', label: { untrusted: true, source: 'provider', text: 'Cats' } }],
      },
      lastErrorCode: null,
    },
  ]);
});

it('keeps a channel without a handle, a profile and a signature', () => {
  const none = { handle: null, profileUrl: null, signature: null };
  const { items } = channelList({ items: [{ ...CHANNEL, ...none }] });
  expect(items[0]).toMatchObject(none);
});

it('leaves out a profile address that is not one', () => {
  const { items } = channelList({ items: [{ ...CHANNEL, profileUrl: 'see my page' }] });
  expect(items[0]?.profileUrl).toBeNull();
});
