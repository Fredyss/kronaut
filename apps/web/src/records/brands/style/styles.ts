import { type BrandsStylesResponse, brandsStyles, type Client } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

export type Styles = BrandsStylesResponse;
export type BrandStyle = Styles['items'][number];
export type Catalogue = Styles['catalogue'];
export type Layout = Catalogue['layouts'][number];
export type Logo = NonNullable<BrandStyle['logos']['onLight']>;
export type Background = BrandStyle['backgrounds'][number];

export const BACKGROUNDS = ['main', 'accent', 'light', 'dark'] as const satisfies Background[];

// The logo URLs end after an hour.
const FRESH_MS = 30 * 60_000;

export function brandStylesKey(workspaceId: string) {
  return ['brand-styles', workspaceId] as const;
}

export function brandStylesQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: brandStylesKey(workspaceId),
    queryFn: async () => (await brandsStyles({ client, path: { workspaceId } })).data,
    staleTime: FRESH_MS,
    refetchOnMount: 'always',
  });
}
