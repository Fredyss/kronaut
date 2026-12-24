import type { Temporal } from 'temporal-polyfill';
import {
  bounded,
  type ChannelExpiringData,
  type ChannelNeedsReauthData,
  type ChannelReconnectedData,
  type ProviderAppMisconfiguredData,
  type WebhookEventInput,
} from './events.ts';

const CODE_MAX = 128;

export function channelNeedsReauthEvent(
  workspaceId: string,
  statusChangedAt: Temporal.Instant,
  data: ChannelNeedsReauthData,
): WebhookEventInput {
  return {
    workspaceId,
    type: 'channel.needs_reauth',
    dedupeKey: `channel.needs_reauth.${data.social_account_id}.${statusChangedAt.toString()}`,
    subjectId: data.social_account_id,
    data,
  };
}

export function channelExpiringEvent(
  workspaceId: string,
  incidentId: string,
  data: ChannelExpiringData,
): WebhookEventInput {
  return {
    workspaceId,
    type: 'channel.expiring',
    dedupeKey: `channel.expiring.${data.social_account_id}.${incidentId}`,
    subjectId: data.social_account_id,
    data,
  };
}

export function channelReconnectedEvent(
  workspaceId: string,
  statusChangedAt: Temporal.Instant,
  data: ChannelReconnectedData,
): WebhookEventInput {
  return {
    workspaceId,
    type: 'channel.reconnected',
    dedupeKey: `channel.reconnected.${data.social_account_id}.${statusChangedAt.toString()}`,
    subjectId: data.social_account_id,
    data,
  };
}

export type AppFlip = { readonly incidentId: string } | { readonly flippedAt: Temporal.Instant };

export function providerAppMisconfiguredEvent(
  workspaceId: string,
  flip: AppFlip,
  data: ProviderAppMisconfiguredData,
): WebhookEventInput {
  const occurrence = 'incidentId' in flip ? flip.incidentId : flip.flippedAt.toString();
  return {
    workspaceId,
    type: 'provider_app.misconfigured',
    dedupeKey: `provider_app.misconfigured.${data.provider_app_id}.${occurrence}`,
    subjectId: data.provider_app_id,
    data: { ...data, code: bounded(data.code, CODE_MAX) },
  };
}
