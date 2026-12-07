import type { ProviderRuntime } from '@kronaut/core';
import { connectFinish, connectStart } from './connect.ts';
import { liveAccountOptions } from './creator.ts';
import type { TiktokSettings } from './manifest.ts';
import { refreshAccess, revokeGrant, type TiktokCredentials, tiktokCredentials } from './oauth.ts';
import { pollVideo, publishVideo, verifyVideo } from './publish.ts';

export const tiktokRuntime: ProviderRuntime<TiktokCredentials, TiktokSettings> = {
  id: 'tiktok',

  parseCredentials: (value) => tiktokCredentials.parse(value),

  connectStart,

  connectFinish,

  refresh: refreshAccess,

  revoke: revokeGrant,

  liveAccountOptions,

  publish: publishVideo,

  poll: pollVideo,

  verify: verifyVideo,
};
