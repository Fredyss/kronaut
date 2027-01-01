import type { Client } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  type ParsedLocation,
  type RouterHistory,
  redirect,
} from '@tanstack/react-router';
import { ApiClientContext } from './base/api/client.ts';
import { isUnauthenticated } from './base/api/errors.ts';
import { accountLocale } from './base/api/locale-choice.ts';
import { meQuery } from './base/api/me.ts';
import { loadNextLocale, m } from './base/locale/i18n.ts';
import { useKeepPage } from './base/ui/use-stay.ts';
import { composeSearch, postSearch } from './composer/compose/search.ts';
import { consentSearch, parseSearch, stringifySearch } from './lists/api-keys/consent/search.ts';
import { inboxSearch } from './lists/inbox/search.ts';
import { analyticsSearch } from './pages/analytics-page/search.ts';
import { channelsSearch } from './pages/channels-page/search.ts';
import { loginSearch } from './records/auth/login-search.ts';
import { createSession, lostReason } from './records/auth/session.ts';
import { rememberAccountHere } from './records/auth/sign-up/has-account.ts';
import { isNewHere, skipWhenSignedUp } from './records/auth/sign-up/sign-up-offer.ts';
import { LoadFailedPage } from './routes/load-failed.tsx';
import { LocaleRoot } from './routes/locale-root.tsx';
import { NotFoundPage } from './routes/not-found.tsx';
import { AppShell } from './routes/shell.tsx';
import { settingsRoutes } from './settings-routes.tsx';
import { calendarSearch } from './views/calendar/search.ts';

export type RouterContext = {
  readonly queryClient: QueryClient;
  readonly client: Client;
  readonly openPath: () => string | undefined;
  readonly signOut: () => void;
  readonly forgetEnded: () => void;
};

function Root() {
  useKeepPage();
  return (
    <>
      <Outlet />
      <Toaster dismissLabel={m.dismiss()} />
    </>
  );
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  beforeLoad: ({ context, preload }) => {
    if (!preload) context.forgetEnded();
  },
  component: Root,
  notFoundComponent: NotFoundPage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: loginSearch,
  beforeLoad: async ({ context: { queryClient, client }, search: { next, reason } }) => {
    if (reason === 'has_account') skipWhenSignedUp(queryClient);
    if (reason !== undefined || !(await isNewHere(queryClient, client))) return;
    throw redirect({ to: '/sign-up', search: next === undefined ? {} : { next }, replace: true });
  },
  component: lazyRouteComponent(() => import('./routes/login.tsx'), 'LoginPage'),
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  component: lazyRouteComponent(() => import('./routes/reset-password.tsx'), 'ResetPasswordPage'),
});

const signUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/sign-up',
  validateSearch: ({ next }: Record<string, unknown>): { readonly next?: string } =>
    typeof next === 'string' ? { next } : {},
  beforeLoad: ({ context }) => skipWhenSignedUp(context.queryClient),
  component: lazyRouteComponent(
    () => import('./routes/settings/account-sign-up.tsx'),
    'SignUpPage',
  ),
});

const setupLinkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/setup-link',
  component: lazyRouteComponent(
    () => import('./routes/settings/account-setup-link.tsx'),
    'SetupLinkPage',
  ),
});

const reviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/review',
  component: lazyRouteComponent(() => import('./routes/review.tsx'), 'ReviewPage'),
});

type OpenedPage = {
  readonly context: RouterContext;
  readonly location: ParsedLocation;
};

async function signedIn({ context, location }: OpenedPage): Promise<void> {
  try {
    const me = await context.queryClient.ensureQueryData(meQuery(context.client));
    rememberAccountHere();
    await loadNextLocale(accountLocale(context.queryClient, me)).catch(() => undefined);
  } catch (error) {
    if (isUnauthenticated(error)) {
      const reason = lostReason();
      const why = reason === undefined ? {} : { reason };
      throw redirect({ to: '/login', search: { next: location.href, ...why } });
    }
    throw error;
  }
}

// Only when the path changes, so a page with unsaved work stays.
function reviewFirst({ context, location }: OpenedPage): void {
  const me = context.queryClient.getQueryData(meQuery(context.client).queryKey);
  if (me?.accessReviewDue && location.pathname !== context.openPath()) {
    throw redirect({ to: '/access-review', search: { next: location.href } });
  }
}

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: async (page) => {
    await signedIn(page);
    reviewFirst(page);
  },
  component: AppShell,
});

const signedInRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'signed-in',
  beforeLoad: signedIn,
});

const agentConsentRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/agent-auth/authorize',
  validateSearch: consentSearch,
  beforeLoad: reviewFirst,
  component: lazyRouteComponent(
    () => import('./routes/settings/integrations-api-keys.tsx'),
    'AgentConsentPage',
  ),
});

const secondFactorRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/second-factor',
  validateSearch: ({ add }: Record<string, unknown>): { readonly add?: 'passkey' | 'app' } =>
    add === 'passkey' || add === 'app' ? { add } : {},
  component: lazyRouteComponent(
    () => import('./routes/settings/account-second-factor.tsx'),
    'SecondFactorPage',
  ),
});

const accessReviewRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/access-review',
  validateSearch: (search: Record<string, unknown>): { readonly next?: string } =>
    typeof search.next === 'string' ? { next: search.next } : {},
  component: lazyRouteComponent(
    () => import('./routes/settings/integrations-api-keys.tsx'),
    'AccessReviewPage',
  ),
});

export type AppRoute = typeof appRoute;

const homeRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/',
  validateSearch: calendarSearch,
  component: lazyRouteComponent(() => import('./routes/calendar.tsx'), 'CalendarPage'),
});

const channelsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/channels',
  validateSearch: channelsSearch,
  component: lazyRouteComponent(() => import('./routes/channels.tsx'), 'ChannelsPage'),
});

const composeRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/compose',
  validateSearch: composeSearch,
  component: lazyRouteComponent(() => import('./routes/compose.tsx'), 'ComposePage'),
});

const inboxRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/inbox',
  validateSearch: inboxSearch,
  component: lazyRouteComponent(() => import('./routes/inbox.tsx'), 'InboxPage'),
});

const mediaRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/media',
  component: lazyRouteComponent(() => import('./routes/media.tsx'), 'MediaPage'),
});

const analyticsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/analytics',
  validateSearch: analyticsSearch,
  component: lazyRouteComponent(() => import('./routes/analytics.tsx'), 'AnalyticsPage'),
});

const postRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/posts/$postId',
  validateSearch: postSearch,
  component: lazyRouteComponent(() => import('./routes/post.tsx'), 'PostPage'),
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  resetPasswordRoute,
  signUpRoute,
  setupLinkRoute,
  reviewRoute,
  signedInRoute.addChildren([agentConsentRoute, secondFactorRoute, accessReviewRoute]),
  appRoute.addChildren([
    homeRoute,
    channelsRoute,
    composeRoute,
    inboxRoute,
    mediaRoute,
    analyticsRoute,
    postRoute,
    settingsRoutes(appRoute),
  ]),
]);

// The router counts the pages of the tab in the state, and undoes a refused step back by it, so that stays. A reload
// keeps the pages behind it with the new one: after a real change of the address, going back could show the old page as
// it was.
function openAnew(href = window.location.href, keepsState = false): void {
  const state = (window.history.state ?? {}) as Partial<ParsedLocation['state']>;
  const { key, __TSR_key, __TSR_index } = state;
  window.history.replaceState(keepsState ? state : { key, __TSR_key, __TSR_index }, '', href);
  // A step back or Esc can stop the load, and nothing of this page may stay on the screen then.
  document.body.hidden = true;
  const load = () => window.location.reload();
  window.addEventListener('popstate', load);
  window.addEventListener('pageshow', load);
  load();
}

export function createApp(client: Client, history?: RouterHistory, loadPage = openAnew) {
  let router: AppRouter | null = null;
  const { queryClient, ...session } = createSession(client, {
    toSignIn: (reason) => void router?.navigate({ to: '/login', search: { reason } }),
    loadAnew: ({ href, keepsState }) => {
      // Unsaved work of the session before can't ask to stay.
      router?.history.destroy();
      loadPage(href, keepsState);
    },
  });
  const openPath = () => router?.state.resolvedLocation?.pathname;
  router = buildRouter({ queryClient, client, openPath, ...session }, history);
  return { router, queryClient };
}

function buildRouter(context: RouterContext, history?: RouterHistory) {
  return createRouter({
    routeTree,
    context,
    defaultPreload: 'intent',
    defaultErrorComponent: LoadFailedPage,
    parseSearch,
    stringifySearch,
    scrollRestoration: true,
    ...(history === undefined ? {} : { history }),
  });
}

export type AppRouter = ReturnType<typeof buildRouter>;

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter;
  }
}

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { authAttempt?: boolean; isProof?: boolean };
    mutationMeta: { authAttempt?: boolean; isProof?: boolean };
  }
}

interface AppProps {
  readonly router: AppRouter;
  readonly queryClient: QueryClient;
  readonly client: Client;
}

export function App({ router, queryClient, client }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <ApiClientContext value={client}>
        <LocaleRoot router={router} client={client} />
      </ApiClientContext>
    </QueryClientProvider>
  );
}
