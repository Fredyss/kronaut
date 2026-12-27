import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { grantLacks } from '../../base/http/grant-scopes.ts';
import { pathId } from '../../base/http/params.ts';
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
  WorkspaceParams,
} from './dto.ts';
import { addMember, removeMember } from './members.ts';
import { presetRoutes } from './preset-routes.ts';
import { createGroup, deleteGroup, listGroups, NAME_MAX, renameGroup } from './store.ts';

const NameBody = z.strictObject({ name: z.string() });

const groupListRoute = defineRoute({
  id: 'groups.list',
  method: 'GET',
  path: PATH,
  auth: ['session', 'grant'],
  action: 'groups:read',
  params: WorkspaceParams,
  response: z.object({ items: z.array(GroupSchema) }),
  summary: 'List account groups',
  description:
    "The workspace's account groups by name, each with its channels in connection order. A restricted principal gets only the groups with a channel in its scope, and only those channels. savedTextId (null for a key without posts:read) and channelSettings are the group's preset for new posts; the server never applies them, so a client copies the text and settings into the draft. Groups never grant access.",
  tags: ['groups'],
});

const groupCreateRoute = defineRoute({
  id: 'groups.create',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: 'groups:write',
  params: WorkspaceParams,
  body: NameBody,
  response: GroupSchema,
  status: 201,
  idempotency: true,
  summary: 'Create an account group',
  description: `The name is trimmed and has 1–${NAME_MAX} characters (422 name_invalid). A name that differs only in case from another group's is 409 group_name_taken. Owners and admins only.`,
  tags: ['groups'],
});

const groupUpdateRoute = defineRoute({
  id: 'groups.update',
  method: 'PATCH',
  path: `${PATH}/:groupId`,
  auth: 'session',
  action: 'groups:write',
  params: GroupParams,
  body: NameBody,
  response: GroupSchema,
  idempotency: true,
  summary: 'Rename an account group',
  description: 'The name follows the same rules as when creating a group. Owners and admins only.',
  tags: ['groups'],
});

const groupDeleteRoute = defineRoute({
  id: 'groups.delete',
  method: 'DELETE',
  path: `${PATH}/:groupId`,
  auth: 'session',
  action: 'groups:write',
  params: GroupParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Delete an account group',
  description:
    'Removes the group and its memberships. Posts keep their destinations; those picked through the group lose the reference to it. Owners and admins only.',
  tags: ['groups'],
});

const memberAddRoute = defineRoute({
  id: 'groups.add_channel',
  method: 'PUT',
  path: MEMBER_PATH,
  auth: 'session',
  action: 'groups:write',
  params: MemberParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Add a channel to an account group',
  description:
    'Idempotent. An unknown group or channel is 404. Existing posts are not changed. Owners and admins only.',
  tags: ['groups'],
});

const memberRemoveRoute = defineRoute({
  id: 'groups.remove_channel',
  method: 'DELETE',
  path: MEMBER_PATH,
  auth: 'session',
  action: 'groups:write',
  params: MemberParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Remove a channel from an account group',
  description:
    'Idempotent. An unknown group or channel is 404. Existing posts are not changed. Owners and admins only.',
  tags: ['groups'],
});

function memberRoutes(): BoundRoute[] {
  return [
    bindRoute(memberAddRoute, async ({ params }, ctx) => {
      const ref = memberRef(params);
      ctx.authorize('groups:write', { workspaceId: ref.workspaceId });
      await ctx.tenant((trx) => addMember(trx, ctx, ref));
      return { body: undefined };
    }),
    bindRoute(memberRemoveRoute, async ({ params }, ctx) => {
      const ref = memberRef(params);
      ctx.authorize('groups:write', { workspaceId: ref.workspaceId });
      await ctx.tenant((trx) => removeMember(trx, ctx, ref));
      return { body: undefined };
    }),
  ];
}

export function groupRoutes({ providers }: { readonly providers: ProviderRegistry }): BoundRoute[] {
  return [
    bindRoute(groupListRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = ctx.readScope('groups:read', workspaceId).filter();
      const rows = await ctx.tenant((trx) => listGroups(trx, workspaceId, scope));
      const hideText = grantLacks(ctx.principal, 'posts:read');
      const shown = hideText ? rows.map((row) => ({ ...row, saved_text_id: null })) : rows;
      return { body: { items: shown.map(groupDto) } };
    }),
    bindRoute(groupCreateRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('groups:write', { workspaceId });
      const row = await ctx.tenant((trx) => createGroup(trx, ctx, workspaceId, body));
      return { status: 201, body: groupDto(row) };
    }),
    bindRoute(groupUpdateRoute, async ({ params, body }, ctx) => {
      const ref = groupRef(params);
      ctx.authorize('groups:write', { workspaceId: ref.workspaceId });
      const row = await ctx.tenant((trx) => renameGroup(trx, ctx, ref, body));
      return { body: groupDto(row) };
    }),
    bindRoute(groupDeleteRoute, async ({ params }, ctx) => {
      const ref = groupRef(params);
      ctx.authorize('groups:write', { workspaceId: ref.workspaceId });
      await ctx.tenant((trx) => deleteGroup(trx, ctx, ref));
      return { body: undefined };
    }),
    ...memberRoutes(),
    ...presetRoutes(providers),
  ];
}
