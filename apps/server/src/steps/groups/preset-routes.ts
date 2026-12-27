import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import {
  GroupParams,
  GroupSchema,
  groupDto,
  groupRef,
  MEMBER_PATH,
  MemberParams,
  memberRef,
  PATH,
} from './dto.ts';
import { setSavedText, updateChannelSettings } from './presets.ts';

const savedTextRoute = defineRoute({
  id: 'groups.set_saved_text',
  method: 'PUT',
  path: `${PATH}/:groupId/saved-text`,
  auth: 'session',
  action: 'groups:write',
  params: GroupParams,
  body: z.strictObject({ savedTextId: z.string().nullable() }),
  response: GroupSchema,
  idempotency: true,
  summary: "Set an account group's starter text",
  description:
    'The saved text kept as the start of new posts for the group, or null for none. The server never applies it to a post: a client copies it into the draft. An unknown saved text is 422 not_found. Existing posts are not changed. Owners and admins only.',
  tags: ['groups'],
});

const channelSettingsRoute = defineRoute({
  id: 'groups.update_channel_settings',
  method: 'PATCH',
  path: `${MEMBER_PATH}/settings`,
  auth: 'session',
  action: 'groups:write',
  params: MemberParams,
  body: z.strictObject({ settings: z.record(z.string(), z.unknown()) }),
  response: GroupSchema,
  idempotency: true,
  summary: "Change a channel's settings in an account group",
  description:
    'The network settings kept for new posts on this channel. Only the fields sent change, and null clears one. The server never applies them to a post: a client copies them into the draft. Only settings that suit every post are taken, such as a Pinterest board; one that belongs to a single post, such as a title, or that the network does not know is 422 unsupported. A channel outside the group is 404, and removing a channel drops its settings. Existing posts are not changed. Owners and admins only.',
  tags: ['groups'],
});

export function presetRoutes(providers: ProviderRegistry): BoundRoute[] {
  return [
    bindRoute(savedTextRoute, async ({ params, body }, ctx) => {
      const ref = groupRef(params);
      ctx.authorize('groups:write', { workspaceId: ref.workspaceId });
      const row = await ctx.tenant((trx) => setSavedText(trx, ctx, ref, body.savedTextId));
      return { body: groupDto(row) };
    }),
    bindRoute(channelSettingsRoute, async ({ params, body }, ctx) => {
      const ref = memberRef(params);
      ctx.authorize('groups:write', { workspaceId: ref.workspaceId });
      const change = { ref, providers, settings: body.settings };
      const row = await ctx.tenant((trx) => updateChannelSettings(trx, ctx, change));
      return { body: groupDto(row) };
    }),
  ];
}
