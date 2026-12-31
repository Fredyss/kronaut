import { agentConsent } from './agent-consent.ts';
import { analytics } from './analytics.ts';
import { apiKeys } from './api-keys.ts';
import { approvals } from './approvals.ts';
import { audienceComments } from './audience-comments.ts';
import { brandImages } from './brand-images.ts';
import { calendarPostMenu } from './calendar-post-menu.ts';
import { channelConnect } from './channel-connect.ts';
import { composer } from './composer.ts';
import { groupPreset } from './group-preset.ts';
import { reviewPage } from './review-page.ts';
import { secondFactor } from './second-factor.ts';
import { sourceCodeLink } from './source-code-link.ts';
import type { Drive } from './support.ts';
import { webhooks } from './webhooks.ts';
import { workspaceData } from './workspace-data.ts';
import { workspaceDeletion } from './workspace-deletion.ts';
import { writeOutcome } from './write-outcome.ts';

export const drives: Readonly<Record<string, Drive>> = {
  composer,
  'calendar-post-menu': calendarPostMenu,
  'api-keys': apiKeys,
  'agent-consent': agentConsent,
  'channel-connect': channelConnect,
  approvals,
  'brand-images': brandImages,
  analytics,
  'audience-comments': audienceComments,
  'source-code-link': sourceCodeLink,
  'review-page': reviewPage,
  'second-factor': secondFactor,
  'workspace-data': workspaceData,
  'workspace-deletion': workspaceDeletion,
  'write-outcome': writeOutcome,
  'group-preset': groupPreset,
  webhooks,
};
