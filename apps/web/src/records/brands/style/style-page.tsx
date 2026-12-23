import { SettingsPage, toast } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { isManager, meQuery } from '../../../base/api/me.ts';
import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { m as settingsText } from '../../../i18n/settings.ts';
import { type Brand, brandsQuery } from '../queries.ts';
import { StyleForm } from './style-form.tsx';
import { brandStylesQuery, type Styles } from './styles.ts';

const route = getRouteApi('/app/settings/brands/$brandId');

function Note({ text }: { readonly text: string }) {
  return <p className="text-muted-foreground text-sm">{text}</p>;
}

interface EditorProps {
  readonly workspaceId: string;
  readonly brand: Brand;
}

// The form starts from an answer of this visit, never from an older one that is still cached, and
// a later read doesn't replace what is being edited.
function Editor({ workspaceId, brand }: EditorProps) {
  const client = useApiClient();
  const { locale } = useLocale();
  const styles = useQuery(brandStylesQuery(client, workspaceId));
  const [start, setStart] = useState<{ styles: Styles; load: number } | null>(null);
  const styleIn = ({ items }: Styles) => items.find((style) => style.brandId === brand.id);
  const load = (read: { data: Styles | undefined; isSuccess: boolean }) => {
    if (!read.isSuccess || read.data === undefined) return false;
    setStart({ styles: read.data, load: (start?.load ?? 0) + 1 });
    return true;
  };
  if (start === null) {
    if (styles.isFetchedAfterMount) load(styles);
    return <LoadState failed={styles.isFetchedAfterMount && styles.isError} />;
  }
  const reload = async () => {
    if (!load(await styles.refetch())) toast(m.error_generic(), 'destructive');
  };
  return (
    <StyleForm
      key={start.load}
      brand={{ workspaceId, brandId: brand.id }}
      style={styleIn(start.styles)}
      latest={styles.data === undefined ? undefined : styleIn(styles.data)}
      catalogue={start.styles.catalogue}
      locale={locale}
      onReload={() => void reload()}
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
