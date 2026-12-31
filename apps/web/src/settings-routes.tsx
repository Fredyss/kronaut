import { createRoute, lazyRouteComponent, redirect } from '@tanstack/react-router';
import type { AppRoute, RouterContext } from './app.tsx';
import { meQuery } from './base/api/me.ts';
import { canReadSystem } from './lists/system/status.ts';

function layoutRoute(appRoute: AppRoute) {
  return createRoute({
    getParentRoute: () => appRoute,
    path: '/settings',
    component: lazyRouteComponent(
      () => import('./routes/settings/settings-layout.tsx'),
      'SettingsLayout',
    ),
  });
}

type SettingsRoute = ReturnType<typeof layoutRoute>;

function accountPages(settingsRoute: SettingsRoute) {
  return [
    createRoute({
      getParentRoute: () => settingsRoute,
      path: '/',
      beforeLoad: () => {
        throw redirect({ to: '/settings/account', replace: true });
      },
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'account',
      component: lazyRouteComponent(
        () => import('./routes/settings/account.tsx'),
        'AccountSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'approvals',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-approvals.tsx'),
        'ApprovalSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'notifications',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-notifications.tsx'),
        'NotificationSettingsPage',
      ),
    }),
  ] as const;
}

function workspacePages(settingsRoute: SettingsRoute) {
  return [
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'tags',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-tags.tsx'),
        'TagSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'brands',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-brands.tsx'),
        'BrandSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'brands/$brandId',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-brand-style.tsx'),
        'BrandStylePage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'groups',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-groups.tsx'),
        'GroupSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'saved-texts',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-saved-texts.tsx'),
        'SavedTextSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'review-links',
      component: lazyRouteComponent(
        () => import('./routes/settings/sharing-review-links.tsx'),
        'ReviewLinkSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'feeds',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-feeds.tsx'),
        'FeedSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'short-links',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-short-links.tsx'),
        'ShortLinkSettingsPage',
      ),
    }),
  ] as const;
}

function dataPages(settingsRoute: SettingsRoute) {
  return [
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'storage',
      component: lazyRouteComponent(
        () => import('./routes/settings/workspace-storage.tsx'),
        'StorageSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'workspace-data',
      component: lazyRouteComponent(
        () => import('./routes/settings/workspace-data.tsx'),
        'WorkspaceDataSettingsPage',
      ),
    }),
  ] as const;
}

function integrationPages(settingsRoute: SettingsRoute) {
  return [
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'workspace-apps',
      component: lazyRouteComponent(
        () => import('./routes/settings/settings-workspace-apps.tsx'),
        'WorkspaceAppSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'webhooks',
      component: lazyRouteComponent(
        () => import('./routes/settings/integrations-webhooks.tsx'),
        'WebhookSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'api-keys',
      component: lazyRouteComponent(
        () => import('./routes/settings/integrations-api-keys.tsx'),
        'ApiKeySettingsPage',
      ),
    }),
  ] as const;
}

async function operatorOnly({ context }: { readonly context: RouterContext }) {
  const me = await context.queryClient.ensureQueryData(meQuery(context.client));
  if (!canReadSystem(me)) throw redirect({ to: '/settings/account', replace: true });
}

function operatorPages(settingsRoute: SettingsRoute) {
  return [
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'networks',
      beforeLoad: operatorOnly,
      component: lazyRouteComponent(
        () => import('./routes/settings/system-networks.tsx'),
        'NetworksSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'networks/$provider',
      beforeLoad: operatorOnly,
      component: lazyRouteComponent(
        () => import('./routes/settings/system-network.tsx'),
        'NetworkSettingsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: 'system',
      beforeLoad: operatorOnly,
      component: lazyRouteComponent(
        () => import('./routes/settings/system.tsx'),
        'SystemSettingsPage',
      ),
    }),
  ] as const;
}

export function settingsRoutes(appRoute: AppRoute) {
  const settingsRoute = layoutRoute(appRoute);
  return settingsRoute.addChildren([
    ...accountPages(settingsRoute),
    ...workspacePages(settingsRoute),
    ...dataPages(settingsRoute),
    ...integrationPages(settingsRoute),
    ...operatorPages(settingsRoute),
  ]);
}
