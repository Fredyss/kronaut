import { channelsSetBrand } from '@kronaut/sdk';
import { Select, toast } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as channelsText } from '../../i18n/channels.ts';
import { activeBrands, brandsKey, brandsQuery } from '../../records/brands/queries.ts';
import { type Channel, channelsKey } from '../../records/channels/queries.ts';
import { postsKey } from '../../records/posts/queries.ts';

export function useSetBrand(workspaceId: string, channelId: string) {
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (brandId: string | null) => ({
        path: { workspaceId, channelId },
        body: { brandId },
      }),
      route: (client, keyed) => channelsSetBrand({ client, ...keyed }),
    },
    {
      refresh: () => [channelsKey(workspaceId), brandsKey(workspaceId), postsKey(workspaceId)],
      done: () => toast(channelsText.channels_brand_saved()),
      report: 'toast',
      says: { codes: { brand_archived: () => m.channels_brand_archived() } },
    },
  );
}

function BrandSelect({ workspaceId, channel }: { workspaceId: string; channel: Channel }) {
  const client = useApiClient();
  const brands = activeBrands(useQuery(brandsQuery(client, workspaceId)).data ?? []);
  const save = useSetBrand(workspaceId, channel.id);
  if (brands.length === 0) return null;
  const value = save.isPending ? save.variables : channel.brandId;
  return (
    <Select
      aria-label={channelsText.channels_brand_of({ name: channel.displayName })}
      value={value ?? ''}
      disabled={save.isPending}
      onChange={(event) => save.mutate(event.currentTarget.value || null)}
      className="w-fit max-w-full"
    >
      <option value="">{m.brand_none()}</option>
      {brands.map((brand) => (
        <option key={brand.id} value={brand.id}>
          {brand.name}
        </option>
      ))}
    </Select>
  );
}

export function ChannelBrand({ channel }: { readonly channel: Channel }) {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  if (workspace === undefined || !isManager(workspace.role)) return null;
  return <BrandSelect workspaceId={workspace.id} channel={channel} />;
}
