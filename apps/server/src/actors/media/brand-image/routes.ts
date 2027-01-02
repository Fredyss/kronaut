import { defineRoute } from '@kronaut/contract';
import type { Database } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import * as z from 'zod';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { createTurns } from '../../../base/http/turns.ts';
import { MediaAssetSchema } from '../dto.ts';
import { MediaError } from '../errors.ts';
import { ImageBody, NoteSchema, PreviewBody, PreviewSchema } from './dto.ts';
import { type Asked, gather, requestOf } from './gather.ts';
import { readNote } from './note.ts';
import { draw } from './problems.ts';
import { saveImage } from './save.ts';

const PATH = '/v1/workspaces/:workspaceId/brand-images';

const making = createTurns({ total: 2, perWorkspace: 2 });
const previewing = createTurns({ total: 12, perWorkspace: 4 });

const WorkspaceParams = z.object({ workspaceId: z.string() });

const imageMakeRoute = defineRoute({
  id: 'brand_images.make',
  method: 'POST',
  path: PATH,
  auth: ['session', 'grant'],
  action: 'media:write',
  params: WorkspaceParams,
  body: ImageBody,
  response: MediaAssetSchema,
  status: 201,
  idempotency: true,
  summary: 'Make a brand image',
  description:
    "Fills one of the brand's layouts with its style and the given texts and photo, and adds the image to the media library. brands.styles lists the layouts with their texts. Nothing is cut: a text that doesn't fit is 422 text_too_long with limit, the number of characters that do, and a character the font lacks is 422 character_missing with that character. A photo or logo whose stored file is missing or damaged is 422 photo_damaged or logo_damaged. An image has the AI label of its photo. A post that uses an image whose words an API key or agent wrote counts as agent-written. Needs access to the whole workspace.",
  tags: ['brand-images'],
});

const imagePreviewRoute = defineRoute({
  id: 'brand_images.preview',
  method: 'POST',
  path: `${PATH}/preview`,
  auth: 'session',
  action: 'media:write',
  params: WorkspaceParams,
  body: PreviewBody,
  response: PreviewSchema,
  idempotency: false,
  summary: 'Preview a brand image',
  description:
    'Draws like brand_images.make and stores nothing. look replaces the saved style, to try one before it is saved. A photo that the layout needs and the request leaves out is drawn as a placeholder.',
  tags: ['brand-images'],
});

const imageNoteRoute = defineRoute({
  id: 'brand_images.get',
  method: 'GET',
  path: `${PATH}/:mediaId`,
  auth: ['session', 'grant'],
  action: 'media:read',
  params: z.object({ workspaceId: z.string(), mediaId: z.string() }),
  response: NoteSchema,
  summary: 'Read how a brand image was made',
  description:
    'The brand, layout, texts and photo of an image that was made from a layout, to make it again with a change. photoId is null when the photo is gone. 404 for any other image.',
  tags: ['brand-images'],
});

export interface BrandImageDeps {
  readonly db: Database;
  readonly store: MediaStore;
}

export function brandImageRoutes({ db, store }: BrandImageDeps): BoundRoute[] {
  const prepare = async (ctx: RequestContext, asked: Asked) => {
    const gathered = await ctx.tenant((trx) => gather(trx, asked), 'read');
    const request = await requestOf({ db, store, logger: ctx.logger }, gathered);
    return { gathered, request };
  };
  return [
    bindRoute(imageMakeRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('media:write', { workspaceId });
      const made = await making(workspaceId, async () => {
        const { gathered, request } = await prepare(ctx, { workspaceId, content: body });
        const image = await draw(request);
        const input = { workspaceId, store, gathered, basedOn: body.basedOn };
        return await ctx.tenant((trx) => saveImage(trx, ctx, input, image));
      });
      return { status: 201, body: made };
    }),
    bindRoute(imagePreviewRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('media:write', { workspaceId });
      const { look, ...content } = body;
      const { bytes, width, height } = await previewing(workspaceId, async () => {
        const { request } = await prepare(ctx, { workspaceId, content, look });
        return await draw({ ...request, sketch: true });
      });
      return { body: { dataBase64: Buffer.from(bytes).toString('base64'), width, height } };
    }),
    bindRoute(imageNoteRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const mediaId = pathId('media', params.mediaId);
      ctx
        .readScope('media:read', workspaceId)
        .refuse(
          () => new MediaError('forbidden', 'media is not available to restricted principals'),
        );
      const note = await ctx.tenant((trx) => readNote(trx, workspaceId, mediaId));
      if (note === null) throw new MediaError('not_found', 'brand image not found');
      return { body: note };
    }),
  ];
}
