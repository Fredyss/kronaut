import { channelsSetBrand } from '@kronaut/sdk';
import { Select, toast } from '@kronaut/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { activeBrands, brandsKey, brandsQuery } from '../../records/brands/queries.ts';
import { type Channel, channelsKey } from '../../records/channels/queries.ts';
import { postsKey } from '../../records/posts/queries.ts';

function brandFailure(error: unknown): string {
  const code = errorCode(error);
  return code === 'brand_archived' ? m.channels_brand_archived() : apiErrorMessage(code);
}

export function useSetBrand(workspaceId: string, channelId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('replace');
  return useMutation({
    mutationFn: async (brandId: string | null) => {
      const request = { path: { workspaceId, channelId }, body: { brandId } };
      await key.send(request, (keyed) => channelsSetBrand({ client, ...keyed }));
    },
    onSuccess: () => {
      key.done();
      toast(m.channels_brand_saved());
    },
    onError: (error) => {
      key.failed(error);
      if (errorStatus(error) !== 401) toast(brandFailure(error), 'destructive');
    },
    onSettled: () =>
      Promise.all(
        [channelsKey, brandsKey, postsKey].map((key) =>
          queryClient.invalidateQueries({ queryKey: key(workspaceId) }),
        ),
      ),
  });
}

function BrandSelect({ workspaceId, channel }: { workspaceId: string; channel: Channel }) {
  const client = useApiClient();
  const brands = activeBrands(useQuery(brandsQuery(client, workspaceId)).data ?? []);
  const save = useSetBrand(workspaceId, channel.id);
  if (brands.length === 0) return null;
  const value = save.isPending ? save.variables : channel.brandId;
  return (
    <Select
      aria-label={m.channels_brand_of({ name: channel.displayName })}
      value={value ?? ''}
      disabled={save.isPending}
      onChange={(event) => save.mutate(event.currentTarget.value || null)}
      className="w-fit"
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
