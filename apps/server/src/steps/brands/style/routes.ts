import { defineRoute } from '@kronaut/contract';
import { encodePublicId } from '@kronaut/core';
import { type MediaStore, readableBackgrounds } from '@kronaut/media';
import * as z from 'zod';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { createTurns } from '../../../base/http/turns.ts';
import { CATALOGUE, CatalogueSchema, LogoSchema, StyleBody, StyleSchema } from './dto.ts';
import { addLogo, drawableLogo, LOGO_MAX_BYTES } from './logos.ts';
import {
  coloursOf,
  type LogoRow,
  type LogoRows,
  listStyles,
  type StyleRow,
  saveStyle,
} from './style-store.ts';

const WORKSPACE = '/v1/workspaces/:workspaceId';
const LOGO_URL_TTL_SECONDS = 60 * 60;
const LOGO_ROUTE_ID = 'brands.logo_add';
const BASE64_MAX_LENGTH = Math.ceil(LOGO_MAX_BYTES / 3) * 4;

export const BRAND_BODY_LIMITS: Readonly<Record<string, number>> = {
  [LOGO_ROUTE_ID]: 3 * 1024 * 1024,
};

const uploading = createTurns({ total: 1, perWorkspace: 1 });

const BrandParams = z.object({ workspaceId: z.string(), brandId: z.string() });

const styleListRoute = defineRoute({
  id: 'brands.styles',
  method: 'GET',
  path: `${WORKSPACE}/brand-styles`,
  auth: ['session', 'grant'],
  action: 'brands:read',
  params: z.object({ workspaceId: z.string() }),
  response: z.object({ items: z.array(StyleSchema), catalogue: CatalogueSchema }),
  summary: 'List brand styles',
  description:
    'The style of each brand that has one: logos (signed URLs, valid for an hour), colours, fonts, tone and the layouts it uses. backgrounds names the brand colours on which text is readable. catalogue lists the layouts with their texts and limits, the formats and the fonts that Kronaut ships. A restricted principal gets only the brands in its scope.',
  tags: ['brands'],
});

const styleSaveRoute = defineRoute({
  id: 'brands.style_save',
  method: 'PUT',
  path: `${WORKSPACE}/brands/:brandId/style`,
  auth: 'session',
  action: 'brands:write',
  params: BrandParams,
  body: StyleBody,
  response: StyleSchema,
  idempotency: true,
  summary: "Save a brand's style",
  description:
    'Replaces the whole style. expectedVersion is the version it was read at, 0 when the brand has none; an older one is 409 version_conflict. At least one logo is needed (422 logo_missing). An image can only use a background that the answer lists in backgrounds. Images made before stay as they are. Owners and admins only.',
  tags: ['brands'],
});

const logoAddRoute = defineRoute({
  id: LOGO_ROUTE_ID,
  method: 'POST',
  path: `${WORKSPACE}/brands/:brandId/logos`,
  auth: 'session',
  action: 'brands:write',
  params: BrandParams,
  body: z.strictObject({ dataBase64: z.base64().min(1).max(BASE64_MAX_LENGTH) }),
  response: LogoSchema,
  status: 201,
  idempotency: true,
  summary: 'Upload a brand logo',
  description:
    "PNG or WebP up to 2 MiB; it is drawn anew and its transparent border is cut off. The logo is used once it is saved in the brand's style; one that isn't is removed after a day. Owners and admins only.",
  tags: ['brands'],
});

export interface StyleRouteDeps {
  readonly store: MediaStore;
  readonly signer: { sign(key: string, ttlSeconds: number): string };
}

export function styleRoutes({ store, signer }: StyleRouteDeps): BoundRoute[] {
  const logoDto = (row: Omit<LogoRow, 'sha256' | 'bytes' | 'marked'>) => ({
    id: encodePublicId('brandLogo', row.id),
    width: row.width,
    height: row.height,
    url: signer.sign(row.storage_key, LOGO_URL_TTL_SECONDS),
  });
  const styleDto = ({ style, logos }: { style: StyleRow; logos: LogoRows }) => {
    const colours = coloursOf(style);
    return StyleSchema.parse({
      brandId: encodePublicId('brand', style.brand_id),
      version: style.version,
      updatedAt: style.updated_at.toISOString(),
      colours,
      headingFont: style.heading_font,
      textFont: style.text_font,
      logos: {
        onLight: logos.onLight === null ? null : logoDto(logos.onLight),
        onDark: logos.onDark === null ? null : logoDto(logos.onDark),
      },
      layouts: style.layouts,
      backgrounds: readableBackgrounds(colours),
      tone: style.tone,
    });
  };
  return [
    bindRoute(styleListRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = ctx.readScope('brands:read', workspaceId).filter();
      const rows = await ctx.tenant((trx) => listStyles(trx, workspaceId, scope));
      return { body: { items: rows.map(styleDto), catalogue: CATALOGUE } };
    }),
    bindRoute(styleSaveRoute, async ({ params, body }, ctx) => {
      const ref = {
        workspaceId: pathId('workspace', params.workspaceId),
        brandId: pathId('brand', params.brandId),
      };
      ctx.authorize('brands:write', { workspaceId: ref.workspaceId });
      return { body: styleDto(await ctx.tenant((trx) => saveStyle(trx, ctx, ref, body))) };
    }),
    bindRoute(logoAddRoute, async ({ params, body }, ctx) => {
      const ref = {
        workspaceId: pathId('workspace', params.workspaceId),
        brandId: pathId('brand', params.brandId),
      };
      ctx.authorize('brands:write', { workspaceId: ref.workspaceId });
      const row = await uploading(ref.workspaceId, async () => {
        const logo = await drawableLogo(Buffer.from(body.dataBase64, 'base64'));
        return await ctx.tenant((trx) => addLogo(trx, ctx, { ref, store }, logo));
      });
      return { status: 201, body: logoDto(row) };
    }),
  ];
}
