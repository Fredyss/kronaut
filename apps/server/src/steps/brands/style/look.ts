import type { TenantDb } from '@kronaut/db';
import type { BrandLook } from '@kronaut/media';
import { HttpError } from '../../../base/http/errors.ts';
import {
  readStored,
  type StoredFilesDeps,
} from '../../../records/original-availability/stored-files.ts';
import type { BrandRef } from '../store.ts';
import type { Look } from './dto.ts';
import {
  coloursOf,
  findStyle,
  type LogoRow,
  type LogoRows,
  requireLogos,
  withLogos,
} from './style-store.ts';

// A look whose logos are still files. `logosAt` is where the request names them.
export interface StoredLook extends Omit<BrandLook, 'logos'> {
  readonly logos: LogoRows;
  readonly logosAt: string;
}

export interface SavedLook {
  readonly version: number;
  readonly layouts: readonly string[];
  readonly look: StoredLook;
}

export async function readLook(
  files: StoredFilesDeps,
  workspaceId: string,
  { logos: { onLight, onDark }, logosAt: path, ...look }: StoredLook,
): Promise<BrandLook> {
  const read = async (logo: LogoRow): Promise<Uint8Array> => {
    const bytes = await readStored(files, { workspaceId, kind: 'logo' }, logo);
    if (bytes !== null) return bytes;
    throw new HttpError('unprocessable', 'The file of a brand logo is missing or damaged.', {
      details: [{ path, code: 'logo_damaged' }],
    });
  };
  return {
    ...look,
    logos: {
      ...(onLight === null ? {} : { onLight: await read(onLight) }),
      ...(onDark === null ? {} : { onDark: await read(onDark) }),
    },
  };
}

export async function savedLook(trx: TenantDb, ref: BrandRef): Promise<SavedLook | null> {
  const row = await findStyle(trx, ref);
  if (row === undefined) return null;
  const [found] = await withLogos(trx, ref.workspaceId, [row]);
  if (found === undefined) return null;
  const { style, logos } = found;
  return {
    version: style.version,
    layouts: style.layouts,
    look: {
      colours: coloursOf(style),
      headingFont: style.heading_font,
      textFont: style.text_font,
      logos,
      logosAt: 'body.brandId',
    },
  };
}

export async function unsavedLook(trx: TenantDb, ref: BrandRef, look: Look): Promise<StoredLook> {
  const logos = await requireLogos(trx, ref, look.logos, 'body.look');
  return { ...look, logos, logosAt: 'body.look.logos' };
}
