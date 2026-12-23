import { SettingsPage } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { isManager, meQuery } from '../../../base/api/me.ts';
import { useLocale } from '../../../base/locale/context.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { m as settingsText } from '../../../i18n/settings.ts';
import { type Brand, brandsQuery } from '../queries.ts';
import { StyleForm } from './style-form.tsx';
import { brandStylesQuery } from './styles.ts';

const route = getRouteApi('/app/settings/brands/$brandId');

function Note({ text }: { readonly text: string }) {
  return <p className="text-muted-foreground text-sm">{text}</p>;
}

function Editor({ workspaceId, brand }: { readonly workspaceId: string; readonly brand: Brand }) {
  const client = useApiClient();
  const { locale } = useLocale();
  const styles = useQuery(brandStylesQuery(client, workspaceId));
  const [loads, setLoads] = useState(0);
  if (styles.data === undefined) return <LoadState failed={styles.isError} />;
  return (
    <StyleForm
      key={loads}
      brand={{ workspaceId, brandId: brand.id }}
      style={styles.data.items.find((style) => style.brandId === brand.id)}
      catalogue={styles.data.catalogue}
      locale={locale}
      onReload={() => setLoads((count) => count + 1)}
    />
  );
}

function BrandStyle({ workspaceId, brandId }: { readonly workspaceId: string; brandId: string }) {
  const client = useApiClient();
  const brands = useQuery(brandsQuery(client, workspaceId));
  const brand = brands.data?.find(({ id }) => id === brandId);
  const title =
    brand === undefined
      ? settingsText.settings_style_open()
      : settingsText.settings_style_title({ name: brand.name });
  return (
    <SettingsPage title={title} intro={settingsText.settings_style_intro()}>
      {brands.data === undefined ? (
        <LoadState failed={brands.isError} />
      ) : brand === undefined ? (
        <Note text={settingsText.settings_style_unknown()} />
      ) : brand.archivedAt !== null ? (
        <Note text={settingsText.settings_style_archived()} />
      ) : (
        <Editor key={brand.id} workspaceId={workspaceId} brand={brand} />
      )}
    </SettingsPage>
  );
}

export function BrandStylePage() {
  const client = useApiClient();
  const { brandId } = route.useParams();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  if (workspace === undefined) return null;
  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/settings/brands"
        className="self-start text-muted-foreground text-sm underline-offset-4 hover:text-foreground hover:underline"
      >
        {settingsText.settings_style_back()}
      </Link>
      {isManager(workspace.role) ? (
        <BrandStyle workspaceId={workspace.id} brandId={brandId} />
      ) : (
        <Note text={settingsText.settings_read_only()} />
      )}
    </div>
  );
}
