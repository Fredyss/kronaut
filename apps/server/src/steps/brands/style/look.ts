import type { TenantDb } from '@kronaut/db';
import { type BrandLook, type MediaStore, readObject } from '@kronaut/media';
import type { BrandRef } from '../store.ts';
import type { Look } from './dto.ts';
import { coloursOf, findStyle, type LogoRows, requireLogos, withLogos } from './style-store.ts';

export interface SavedLook {
  readonly version: number;
  readonly layouts: readonly string[];
  readonly look: BrandLook;
}

async function logoBytes(
  store: MediaStore,
  { onLight, onDark }: LogoRows,
): Promise<BrandLook['logos']> {
  return {
    ...(onLight === null ? {} : { onLight: await readObject(store, onLight.storage_key) }),
    ...(onDark === null ? {} : { onDark: await readObject(store, onDark.storage_key) }),
  };
}

export async function savedLook(
  trx: TenantDb,
  store: MediaStore,
  ref: BrandRef,
): Promise<SavedLook | null> {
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
      logos: await logoBytes(store, logos),
    },
  };
}

export async function unsavedLook(
  trx: TenantDb,
  store: MediaStore,
  ref: BrandRef,
  look: Look,
): Promise<BrandLook> {
  return {
    ...look,
    logos: await logoBytes(store, await requireLogos(trx, ref, look.logos, 'body.look')),
  };
}
