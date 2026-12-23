import { encodePublicId } from '@kronaut/core';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import type { MemberRef } from './members.ts';
import type { GroupRow } from './store.ts';

export const PATH = '/v1/workspaces/:workspaceId/groups';
export const MEMBER_PATH = `${PATH}/:groupId/channels/:channelId`;

export const WorkspaceParams = z.object({ workspaceId: z.string() });
export const GroupParams = z.object({ workspaceId: z.string(), groupId: z.string() });
export const MemberParams = GroupParams.extend({ channelId: z.string() });
export const GroupSchema = z.object({
  id: z.string(),
  name: z.string(),
  channelIds: z.array(z.string()),
  savedTextId: z.string().nullable(),
  channelSettings: z.array(
    z.object({ channelId: z.string(), settings: z.record(z.string(), z.unknown()) }),
  ),
});

export function groupDto(row: GroupRow) {
  return GroupSchema.parse({
    id: encodePublicId('group', row.id),
    name: row.name,
    channelIds: row.channel_ids.map((id) => encodePublicId('socialAccount', id)),
    savedTextId: row.saved_text_id === null ? null : encodePublicId('savedText', row.saved_text_id),
    channelSettings: row.channel_settings.map(({ id, settings }) => ({
      channelId: encodePublicId('socialAccount', id),
      settings,
    })),
  });
}

export function groupRef(params: z.output<typeof GroupParams>) {
  return {
    workspaceId: pathId('workspace', params.workspaceId),
    groupId: pathId('group', params.groupId),
  };
}

export function memberRef(params: z.output<typeof MemberParams>): MemberRef {
  return { ...groupRef(params), accountId: pathId('socialAccount', params.channelId) };
}
