import { type Client, postsReschedule } from '@kronaut/sdk';
import { isAmbiguous } from '../../base/api/errors.ts';
import type { TiktokConsent } from '../../base/providers/tiktok/consent.ts';
import type { Post } from './queries.ts';

export interface Reschedule {
  readonly client: Client;
  readonly workspaceId: string;
  readonly post: { readonly id: string; readonly version: number };
  readonly target: { readonly scheduleLocal: string; readonly scheduleTz: string };
  readonly consent?: Record<string, TiktokConsent>;
  readonly key: string;
  readonly attempts: number;
}

export async function reschedulePost(write: Reschedule): Promise<Post> {
  const { client, workspaceId, post, target, consent, key } = write;
  const body = {
    expectedVersion: post.version,
    ...target,
    ...(consent === undefined ? {} : { consent }),
  };
  for (let attempt = 1; ; attempt++) {
    try {
      const { data } = await postsReschedule({
        client,
        path: { workspaceId, postId: post.id },
        body,
        headers: { 'Idempotency-Key': key },
      });
      return data;
    } catch (error) {
      if (attempt >= write.attempts || !isAmbiguous(error)) throw error;
    }
  }
}
