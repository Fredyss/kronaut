import { brandsLogoAdd, brandsStyleSave } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useKeyedWrite } from '../../../base/api/keyed-write.ts';
import { freshPatience, whenFree } from '../../../base/api/when-free.ts';
import { useWhileOpen } from '../../../base/api/while-open.ts';
import type { Says } from '../../../base/api/write-failure.ts';
import { m as settingsText } from '../../../i18n/settings.ts';
import type { LogoPlace, StyleBody } from './draft.ts';
import { type BrandStyle, brandStylesKey, type Logo } from './styles.ts';

export interface BrandRef {
  readonly workspaceId: string;
  readonly brandId: string;
}

const LOGO_SAYS: Says = {
  codes: {
    unsupported_media_type: () => settingsText.settings_style_logo_type(),
    payload_too_large: () => settingsText.settings_style_logo_size(),
  },
  details: {
    logo_undecodable: () => settingsText.settings_style_logo_broken(),
    logo_too_many_pixels: () => settingsText.settings_style_logo_pixels(),
    logo_empty: () => settingsText.settings_style_logo_empty(),
    logo_too_narrow: () => settingsText.settings_style_logo_narrow(),
    too_many_logos: () => settingsText.settings_style_logo_many(),
  },
};

const STYLE_SAYS: Says = {
  codes: {
    version_conflict: () => settingsText.settings_style_changed(),
    brand_archived: () => settingsText.settings_style_archived(),
  },
  details: { logo_missing: () => settingsText.settings_style_logo_missing() },
};

export function useAddLogo(ref: BrandRef, onAdded: (logo: Logo, place: LogoPlace) => void) {
  const whileOpen = useWhileOpen();
  return useKeyedWrite(
    {
      kind: 'create',
      request: ({ dataBase64 }: { place: LogoPlace; dataBase64: string }) => ({
        path: { ...ref },
        body: { dataBase64 },
      }),
      route: (client, keyed) =>
        whenFree(freshPatience(), () => brandsLogoAdd({ client, ...keyed }), whileOpen()),
    },
    {
      refresh: () => [],
      done: (logo, { place }) => onAdded(logo, place),
      report: 'inline',
      says: LOGO_SAYS,
    },
  );
}

export function useSaveStyle(ref: BrandRef, onSaved: (style: BrandStyle) => void) {
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (body: StyleBody) => ({ path: { ...ref }, body }),
      route: (client, keyed) => brandsStyleSave({ client, ...keyed }),
    },
    {
      refresh: () => [brandStylesKey(ref.workspaceId)],
      done: (style) => {
        toast(settingsText.settings_style_saved());
        onSaved(style);
      },
      report: 'inline',
      says: STYLE_SAYS,
    },
  );
}
