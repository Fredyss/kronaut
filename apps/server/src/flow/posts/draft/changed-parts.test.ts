import { describe, expect, it } from 'vitest';
import type { PostDto } from '../read/dto.ts';
import { changedParts } from './changed-parts.ts';

type Destination = PostDto['destinations'][number];

function destination(publishType: string, variant: number | null): Destination {
  return {
    ...{ id: `dst_${publishType}`, accountId: 'acc_a', provider: 'fake', publishType, variant },
    ...{ deliveryMode: 'auto', settings: {}, state: 'draft', stateReason: null, version: 1 },
    ...{ scheduledAt: null, remoteUrl: null, publishedAt: null, frozenAt: null },
    ...{ lastErrorCode: null, skipSignature: false, sourceGroupId: null },
    ...{ signature: null, signatureHeld: false, standingApprovalId: null },
    nextPartAt: null,
    coverResult: null,
  };
}

function post(destinations: Destination[]) {
  const item = {
    ...{ position: 0, role: 'main' as const, doc: { type: 'doc' }, media: [] },
    delayMinutes: null,
  };
  return { title: null, items: [item], variants: [{ items: [item] }], destinations };
}

describe('changedParts', () => {
  it('sees a text of its own move between two post types of one channel', () => {
    const before = post([destination('post', 0), destination('reel', null)]);
    const after = post([destination('post', null), destination('reel', 0)]);
    expect(changedParts(before, after)).toEqual(['variants']);
  });

  it('sees a reply that waits longer', () => {
    const reply = { position: 1, role: 'thread' as const, doc: { type: 'doc' }, media: [] };
    const withDelay = (delayMinutes: number) => {
      const saved = post([destination('post', null)]);
      return { ...saved, items: [...saved.items, { ...reply, delayMinutes }] };
    };
    expect(changedParts(withDelay(5), withDelay(60))).toEqual(['items']);
  });

  it('ignores what an edit does not set', () => {
    const [before, after] = [destination('post', null), destination('post', null)];
    const saved = { ...after, id: 'dst_new', version: 2, signature: { type: 'doc' } };
    expect(changedParts(post([before]), post([saved]))).toEqual([]);
  });
});
