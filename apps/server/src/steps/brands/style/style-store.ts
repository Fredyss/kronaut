import { type AccessScope, decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { brandInScope } from '../../../access/post-access/reads.ts';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { MARKED, type StoredBytes } from '../../../records/original-availability/stored-files.ts';
import { auditBrand, type BrandRef } from '../store.ts';
import { lockActiveBrand } from './brand-lock.ts';
import type { StyleInput, Tone } from './dto.ts';

type LogoIds = StyleInput['logos'];

const LOGO_COLUMNS = ['id', 'storage_key', 'sha256', 'bytes', 'width', 'height', MARKED] as const;

export interface LogoRow extends StoredBytes {
  readonly id: string;
  readonly width: number;
  readonly height: number;
}

export interface LogoRows {
  readonly onLight: LogoRow | null;
  readonly onDark: LogoRow | null;
}

const STYLE_COLUMNS = [
  'workspace_id',
  'brand_id',
  'version',
  'logo_on_light_id',
  'logo_on_dark_id',
  'colour_main',
  'colour_accent',
  'colour_light',
  'colour_dark',
  'heading_font',
  'text_font',
  'layouts',
  'tone',
  'updated_at',
] as const;

function styleRows(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('brand_styles as s')
    .select(STYLE_COLUMNS)
    .where('s.workspace_id', '=', workspaceId);
}

export type StyleRow = Awaited<ReturnType<ReturnType<typeof styleRows>['execute']>>[number];

export function coloursOf(style: StyleRow) {
  return {
    main: style.colour_main,
    accent: style.colour_accent,
    light: style.colour_light,
    dark: style.colour_dark,
  };
}

export async function listStyles(trx: TenantDb, workspaceId: string, scope: AccessScope | null) {
  let query = styleRows(trx, workspaceId);
  if (scope !== null) {
    query = query.where(brandInScope(scope, { id: 's.brand_id', workspace: 's.workspace_id' }));
  }
  const styles = await query.orderBy('s.brand_id').execute();
  return await withLogos(trx, workspaceId, styles);
}

export async function withLogos(trx: TenantDb, workspaceId: string, styles: readonly StyleRow[]) {
  const ids = styles.flatMap((style) => [style.logo_on_light_id, style.logo_on_dark_id]);
  const logos = await logosById(trx, workspaceId, ids);
  return styles.map((style) => ({
    style,
    logos: {
      onLight: logos.get(style.logo_on_light_id ?? '') ?? null,
      onDark: logos.get(style.logo_on_dark_id ?? '') ?? null,
    },
  }));
}

async function logosById(trx: TenantDb, workspaceId: string, ids: readonly (string | null)[]) {
  const wanted = ids.filter((id) => id !== null);
  if (wanted.length === 0) return new Map<string, LogoRow>();
  const rows = await trx
    .selectFrom('brand_logos')
    .select(LOGO_COLUMNS)
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', wanted)
    .execute();
  return new Map<string, LogoRow>(rows.map((row) => [row.id, row]));
}

export async function findStyle(trx: TenantDb, { workspaceId, brandId }: BrandRef) {
  return await styleRows(trx, workspaceId).where('s.brand_id', '=', brandId).executeTakeFirst();
}

async function ownLogo(
  trx: TenantDb,
  { workspaceId, brandId }: BrandRef,
  path: string,
  value: string | null,
): Promise<LogoRow | null> {
  if (value === null) return null;
  const id = decodePublicId('brandLogo', value);
  const row =
    id === null
      ? undefined
      : await trx
          .selectFrom('brand_logos')
          .select(LOGO_COLUMNS)
          .where('workspace_id', '=', workspaceId)
          .where('brand_id', '=', brandId)
          .where('id', '=', id)
          .executeTakeFirst();
  if (row !== undefined) return row;
  throw new HttpError('unprocessable', 'The brand has no such logo.', {
    details: [{ path, code: 'logo_unknown' }],
  });
}

export async function requireLogos(
  trx: TenantDb,
  ref: BrandRef,
  ids: LogoIds,
  at = 'body',
): Promise<LogoRows> {
  const onLight = await ownLogo(trx, ref, `${at}.logos.onLight`, ids.onLight);
  const onDark = await ownLogo(trx, ref, `${at}.logos.onDark`, ids.onDark);
  if (onLight === null && onDark === null) {
    throw new HttpError('unprocessable', 'A brand style needs at least one logo.', {
      details: [{ path: `${at}.logos`, code: 'logo_missing' }],
    });
  }
  return { onLight, onDark };
}

function cleaned(values: readonly string[]): string[] {
  const texts = values.map((value) => value.trim());
  return [...new Set(texts.filter((text) => text !== ''))];
}

function cleanTone(tone: Tone): Tone {
  return {
    description: tone.description.trim(),
    use: cleaned(tone.use),
    avoid: cleaned(tone.avoid),
    samples: cleaned(tone.samples),
  };
}

export async function saveStyle(
  trx: TenantDb,
  ctx: RequestContext,
  ref: BrandRef,
  input: StyleInput,
) {
  await lockActiveBrand(trx, ref);
  const current = await findStyle(trx, ref);
  if ((current?.version ?? 0) !== input.expectedVersion) {
    throw new HttpError('version_conflict', 'The brand style was changed by someone else.');
  }
  const logos = await requireLogos(trx, ref, input.logos);
  const { colours } = input;
  const values = {
    logo_on_light_id: logos.onLight?.id ?? null,
    logo_on_dark_id: logos.onDark?.id ?? null,
    colour_main: colours.main.toLowerCase(),
    colour_accent: colours.accent.toLowerCase(),
    colour_light: colours.light.toLowerCase(),
    colour_dark: colours.dark.toLowerCase(),
    heading_font: input.headingFont,
    text_font: input.textFont,
    layouts: [...new Set<string>(input.layouts)],
    tone: JSON.stringify(cleanTone(input.tone)),
  };
  const style = await trx
    .insertInto('brand_styles')
    .values({ workspace_id: ref.workspaceId, brand_id: ref.brandId, ...values })
    .onConflict((oc) =>
      oc
        .columns(['workspace_id', 'brand_id'])
        .doUpdateSet({ ...values, version: sql<number>`brand_styles.version + 1` }),
    )
    .returning(STYLE_COLUMNS)
    .executeTakeFirstOrThrow();
  const args = { version: style.version };
  await auditBrand(trx, ctx, { ref, action: 'brand.style_updated', args });
  return { style, logos };
}
