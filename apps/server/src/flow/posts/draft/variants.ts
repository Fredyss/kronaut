import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import type { PostRef } from '../../../access/post-access/locks.ts';
import type { IssueDetail } from '../../../base/http/errors.ts';
import { holdOriginals } from '../../../records/original-availability/original.ts';
import type { Resolving, ResolvingItems } from '../deps.ts';
import type { PlacedDestination, ResolvedDestination } from './destinations.ts';
import { ItemsInput, insertItems, mediaIn, type ResolvedItem, resolveItems } from './items.ts';

export const VariantsInput = z.array(z.object({ items: ItemsInput })).max(50);

type VariantsBody = z.output<typeof VariantsInput>;

interface ContentBody {
  readonly items?: z.output<typeof ItemsInput> | undefined;
  readonly variants?: VariantsBody | undefined;
}

interface VariantPointer {
  readonly variant?: number | null | undefined;
}

function checkReferences(
  details: IssueDetail[],
  count: number,
  destinations: readonly VariantPointer[],
): void {
  const used = new Set<number>();
  for (const [index, { variant }] of destinations.entries()) {
    if (variant === undefined || variant === null) continue;
    if (variant >= count) {
      details.push({ path: `body.destinations.${index}.variant`, code: 'variant_unknown' });
    } else {
      used.add(variant);
    }
  }
  for (let index = 0; index < count; index++) {
    if (!used.has(index)) details.push({ path: `body.variants.${index}`, code: 'variant_unused' });
  }
}

// Holds the media of the post, and the media and covers that the request names, in one statement. One for each item
// would take them in the order of the text, and two requests with the same videos could wait for each other. The
// moments' pictures are changed after it: an AI label being set on any video of the draft may be waiting for such a
// picture.
export async function resolvingContent(
  resolving: Resolving,
  { items = [], variants = [] }: ContentBody,
  had: ReadonlySet<string>,
): Promise<ResolvingItems> {
  const named = mediaIn([...items, ...variants.flatMap((variant) => variant.items)]);
  const held = await resolving.stills?.hold(resolving.trx);
  const ids = [...new Set([...had, ...named, ...(held?.pictures ?? [])])];
  const originals = await holdOriginals(resolving.trx, resolving.workspaceId, ids, held?.videos);
  return { ...resolving, had, originals, held };
}

export async function resolveVariants(
  resolving: ResolvingItems,
  list: VariantsBody,
  destinations: readonly VariantPointer[],
): Promise<(readonly ResolvedItem[])[]> {
  const resolved: (readonly ResolvedItem[])[] = [];
  for (const [index, variant] of list.entries()) {
    const items = await resolveItems(resolving, variant.items, `body.variants.${index}.items`);
    if (items !== null) resolved.push(items);
  }
  checkReferences(resolving.details, list.length, destinations);
  return resolved;
}

export async function insertVariant(
  trx: TenantDb,
  post: PostRef,
  isDefault: boolean,
  items: readonly ResolvedItem[],
): Promise<string> {
  const { id } = await trx
    .insertInto('post_variants')
    .values({ workspace_id: post.workspaceId, post_id: post.postId, is_default: isDefault })
    .returning('id')
    .executeTakeFirstOrThrow();
  await insertItems(trx, { ...post, variantId: id }, items);
  return id;
}

export async function insertVariants(
  trx: TenantDb,
  post: PostRef,
  variants: readonly (readonly ResolvedItem[])[],
): Promise<string[]> {
  const ids: string[] = [];
  for (const items of variants) ids.push(await insertVariant(trx, post, false, items));
  return ids;
}

export function place(
  destinations: readonly ResolvedDestination[],
  defaultId: string,
  variantIds: readonly string[],
): PlacedDestination[] {
  return destinations.map((d) => {
    const variantId = d.variant === null ? defaultId : variantIds[d.variant];
    if (variantId === undefined) throw new Error(`variant ${d.variant} was not inserted`);
    return { ...d, variantId };
  });
}

export async function hasVariants(trx: TenantDb, { workspaceId, postId }: PostRef) {
  const row = await trx
    .selectFrom('post_variants')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .where('is_default', '=', false)
    .limit(1)
    .executeTakeFirst();
  return row !== undefined;
}

export async function pruneVariants(trx: TenantDb, { workspaceId, postId }: PostRef) {
  await trx
    .deleteFrom('post_variants')
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .where('is_default', '=', false)
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom('post_destinations as d')
            .select('d.id')
            .whereRef('d.workspace_id', '=', 'post_variants.workspace_id')
            .whereRef('d.variant_id', '=', 'post_variants.id'),
        ),
      ),
    )
    .execute();
}
