import type { BaseContext, LiveAccountOptions, RefreshInput } from '@kronaut/core';
import * as z from 'zod';
import { callApi } from './api.ts';
import { type Interaction, PRIVACY_LEVELS } from './consent.ts';
import type { TiktokCredentials } from './oauth.ts';

const creatorInfo = z.looseObject({
  creator_avatar_url: z.string().optional(),
  creator_nickname: z.string().optional(),
  privacy_level_options: z.array(z.string()),
  comment_disabled: z.boolean().optional(),
  duet_disabled: z.boolean().optional(),
  stitch_disabled: z.boolean().optional(),
  max_video_post_duration_sec: z.number().int().positive().optional(),
});
export type CreatorInfo = z.infer<typeof creatorInfo>;

export function readCreator(ctx: BaseContext, token: string): Promise<CreatorInfo> {
  return callApi(ctx, 'none', {
    path: '/post/publish/creator_info/query/',
    token,
    schema: creatorInfo,
  });
}

export function disabledInteractions(creator: CreatorInfo): readonly Interaction[] {
  const flags: readonly (readonly [Interaction, boolean | undefined])[] = [
    ['allowComment', creator.comment_disabled],
    ['allowDuet', creator.duet_disabled],
    ['allowStitch', creator.stitch_disabled],
  ];
  return flags.filter(([, disabled]) => disabled === true).map(([field]) => field);
}

function knownLevels(options: readonly string[]): readonly string[] {
  return PRIVACY_LEVELS.filter((level) => options.includes(level));
}

function httpsUrl(value: string | undefined): string | undefined {
  return value !== undefined && URL.canParse(value) && new URL(value).protocol === 'https:'
    ? value
    : undefined;
}

export async function liveAccountOptions(
  ctx: BaseContext,
  { credentials }: RefreshInput<TiktokCredentials>,
): Promise<LiveAccountOptions> {
  const creator = await readCreator(ctx, credentials.accessToken);
  const nickname = creator.creator_nickname?.trim() ?? '';
  const avatarUrl = httpsUrl(creator.creator_avatar_url);
  const maxSec = creator.max_video_post_duration_sec;
  return {
    ...(nickname === '' ? {} : { nickname }),
    ...(avatarUrl === undefined ? {} : { avatarUrl }),
    options: {
      privacyLevel: knownLevels(creator.privacy_level_options).map((level) => ({
        value: level,
        label: level,
      })),
    },
    disabled: disabledInteractions(creator),
    ...(maxSec === undefined ? {} : { maxVideoDurationSec: maxSec }),
  };
}
