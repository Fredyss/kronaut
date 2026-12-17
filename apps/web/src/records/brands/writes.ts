import { brandsCreate, brandsUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { failureText, type Says } from '../../base/api/write-failure.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { brandsKey } from './queries.ts';

const BRAND_SAYS: Says = {
  codes: {
    brand_name_taken: () => settingsText.settings_brand_name_taken(),
    brand_in_use: () => settingsText.settings_brand_in_use(),
  },
  details: { name_invalid: () => settingsText.settings_brand_name_invalid() },
};

export function brandError(error: unknown): string {
  return failureText(error, BRAND_SAYS);
}

export function useCreateBrand(workspaceId: string, onCreated: () => void) {
  return useKeyedWrite(
    {
      kind: 'create',
      request: (name: string) => ({ path: { workspaceId }, body: { name } }),
      route: (client, keyed) => brandsCreate({ client, ...keyed }),
    },
    {
      refresh: () => [brandsKey(workspaceId)],
      done: (brand) => {
        toast(settingsText.settings_brand_created({ name: brand.name }));
        onCreated();
      },
      report: 'inline',
    },
  );
}

interface BrandChange {
  readonly name?: string;
  readonly archived?: boolean;
}

function savedText(body: BrandChange): string {
  if (body.archived === undefined) return settingsText.settings_brand_saved();
  return body.archived
    ? settingsText.settings_brand_archived_done()
    : settingsText.settings_brand_unarchived_done();
}

export function useUpdateBrand(workspaceId: string, brandId: string) {
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (body: BrandChange) => ({ path: { workspaceId, brandId }, body }),
      route: (client, keyed) => brandsUpdate({ client, ...keyed }),
    },
    {
      refresh: () => [brandsKey(workspaceId)],
      done: (_brand, body) => toast(savedText(body)),
      report: 'toast',
      says: BRAND_SAYS,
    },
  );
}
