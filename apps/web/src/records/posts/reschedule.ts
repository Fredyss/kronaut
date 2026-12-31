import { type Client, type PostsRescheduleData, postsReschedule } from '@kronaut/sdk';
import { isAmbiguous } from '../../base/api/errors.ts';
import type { KeyHeaders } from '../../base/api/write-key.ts';
import type { TiktokConsent } from '../../base/providers/tiktok/consent.ts';
import type { Post } from './queries.ts';

export type RescheduleBody = PostsRescheduleData['body'];

export interface RescheduleMove {
  readonly post: { readonly version: number };
  readonly target: { readonly scheduleLocal: string; readonly scheduleTz: string };
  readonly consent?: Record<string, TiktokConsent> | undefined;
  readonly acknowledgeDuplicate?: boolean | undefined;
}

export function rescheduleBody(move: RescheduleMove): RescheduleBody {
  const { post, target, consent, acknowledgeDuplicate } = move;
  return {
    expectedVersion: post.version,
    ...target,
    ...(consent === undefined ? {} : { consent }),
    ...(acknowledgeDuplicate === true ? { acknowledgeDuplicate } : {}),
  };
}

export interface Reschedule {
  readonly client: Client;
  readonly workspaceId: string;
  readonly postId: string;
  readonly body: RescheduleBody;
  readonly headers: KeyHeaders;
  readonly attempts: number;
}

export async function reschedulePost(write: Reschedule): Promise<Post> {
  const { client, workspaceId, postId, body, headers } = write;
  for (let attempt = 1; ; attempt++) {
    try {
      const { data } = await postsReschedule({
        client,
        path: { workspaceId, postId },
        body,
        headers,
      });
      return data;
    } catch (error) {
      if (attempt >= write.attempts || !isAmbiguous(error)) throw error;
    }
  }
}
