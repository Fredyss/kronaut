import { createRoute, lazyRouteComponent } from '@tanstack/react-router';
import type { AppRoute } from './app.tsx';
import { composeSearch, postSearch } from './composer/compose/search.ts';
import { inboxSearch } from './lists/inbox/search.ts';
import { analyticsSearch } from './pages/analytics-page/search.ts';
import { channelsSearch } from './pages/channels-page/search.ts';
import { audienceSearch } from './views/audience/search.ts';
import { calendarSearch } from './views/calendar/search.ts';

export function pageRoutes(appRoute: AppRoute) {
  return [
    createRoute({
      getParentRoute: () => appRoute,
      path: '/',
      validateSearch: calendarSearch,
      component: lazyRouteComponent(() => import('./routes/calendar.tsx'), 'CalendarPage'),
    }),
    createRoute({
      getParentRoute: () => appRoute,
      path: '/channels',
      validateSearch: channelsSearch,
      component: lazyRouteComponent(() => import('./routes/channels.tsx'), 'ChannelsPage'),
    }),
    createRoute({
      getParentRoute: () => appRoute,
      path: '/compose',
      validateSearch: composeSearch,
      component: lazyRouteComponent(() => import('./routes/compose.tsx'), 'ComposePage'),
    }),
    createRoute({
      getParentRoute: () => appRoute,
      path: '/inbox',
      validateSearch: inboxSearch,
      component: lazyRouteComponent(() => import('./routes/inbox.tsx'), 'InboxPage'),
    }),
    createRoute({
      getParentRoute: () => appRoute,
      path: '/comments',
      validateSearch: audienceSearch,
      component: lazyRouteComponent(() => import('./routes/audience.tsx'), 'AudiencePage'),
    }),
    createRoute({
      getParentRoute: () => appRoute,
      path: '/media',
      component: lazyRouteComponent(() => import('./routes/media.tsx'), 'MediaPage'),
    }),
    createRoute({
      getParentRoute: () => appRoute,
      path: '/analytics',
      validateSearch: analyticsSearch,
      component: lazyRouteComponent(() => import('./routes/analytics.tsx'), 'AnalyticsPage'),
    }),
    createRoute({
      getParentRoute: () => appRoute,
      path: '/posts/$postId',
      validateSearch: postSearch,
      component: lazyRouteComponent(() => import('./routes/post.tsx'), 'PostPage'),
    }),
  ] as const;
}
