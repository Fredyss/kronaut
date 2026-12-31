import { authLogout } from '@kronaut/sdk';
import { Button, buttonVariants, toast } from '@kronaut/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { NotificationsBell } from '../../actions/notifications/bell.tsx';
import { useApiClient } from '../../base/api/client.ts';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { withinLimit } from '../../base/api/lost-answer.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { forgetChanges } from '../../base/api/session-change.ts';
import { isOfThisSession } from '../../base/api/session-watch.ts';
import { m } from '../../base/locale/i18n.ts';
import { useDisclosure } from '../../base/ui/disclosure.ts';
import { startHold, useHeld } from '../../base/ui/use-stay.ts';
import { RestorePauseNotice } from '../../records/restore-pause/notice.tsx';
import { ThemeToggle } from '../../records/theme/theme.tsx';
import { NoWorkspace } from './no-workspace.tsx';
import { Rail } from './rail.tsx';

const ACCOUNT_PATH = '/settings/account';
const LOGOUT = ['logout'];
const LOGOUT_LIMIT_MS = 15_000;
const SecondFactorBar = lazy(() => import('./second-factor-bar.tsx'));

function AccountMenu({ name, email }: { readonly name: string; readonly email: string | null }) {
  const { open, toggle, root, button, panelId } = useDisclosure();
  const client = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const held = useHeld();
  const leave = async () => {
    forgetChanges();
    queryClient.clear();
    await navigate({ to: '/login', replace: true });
  };
  const logout = useMutation({
    mutationKey: LOGOUT,
    // A session that has ended already is what this asks for.
    meta: { authAttempt: true },
    // Offline it fails at once, and doesn't sign the person out later.
    networkMode: 'always',
    // No sign-in change starts now: its answer would find nobody.
    onMutate: () => ({
      letGo: startHold('leaving'),
      itself: queryClient.getMutationCache().findAll({ mutationKey: LOGOUT }).at(-1),
    }),
    mutationFn: () => withinLimit(authLogout({ client }), LOGOUT_LIMIT_MS),
    onSettled: (_answer, _error, _values, started) => started?.letGo(),
    onSuccess: leave,
    onError: async (error, _values, started) => {
      // The session ended another way meanwhile, so this says nothing about whoever has signed in since.
      if (!isOfThisSession(queryClient, started?.itself)) return;
      if (isUnauthenticated(error)) await leave();
      else toast(m.error_logout_failed(), 'destructive');
    },
  });
  return (
    <div ref={root} className="relative">
      <Button
        ref={button}
        variant="ghost"
        size="sm"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
      >
        <span className="max-w-40 truncate">{name}</span>
      </Button>
      {open ? (
        <div
          id={panelId}
          className="absolute right-0 z-40 mt-2 flex min-w-56 flex-col gap-3 rounded-lg border bg-popover p-3 text-popover-foreground shadow-md"
        >
          <div className="flex flex-col gap-0.5 text-sm">
            <span className="font-medium">{name}</span>
            {email === null ? null : <span className="text-muted-foreground">{email}</span>}
          </div>
          <Link
            to={ACCOUNT_PATH}
            onClick={toggle}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            {m.settings_title()}
          </Link>
          <Button
            variant="outline"
            size="sm"
            disabled={logout.isPending}
            onClick={() => {
              if (held === 'codes') toast(m.account_logout_codes(), 'destructive');
              else if (held === 'change') toast(m.change_wait());
              else logout.mutate();
            }}
          >
            {m.account_logout()}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function AppShell() {
  const client = useApiClient();
  const me = useQuery(meQuery(client)).data;
  const pathname = useLocation({ select: (location) => location.pathname });
  if (me === undefined) return null;
  const workspace = me.workspaces[0];
  const name = me.user.displayName ?? me.user.email ?? m.account_menu();
  return (
    <div className="flex min-h-svh">
      <Rail workspace={workspace} />
      <div className="flex min-w-0 flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <header className="flex items-center min-h-14 gap-4 border-b px-4 py-2 md:px-6">
          {workspace === undefined ? null : (
            <span className="flex min-w-0 items-center gap-2 text-sm">
              <span className="sr-only">{m.workspace_label()}</span>
              <span className="truncate font-semibold">{workspace.name}</span>
            </span>
          )}
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {workspace === undefined ? null : <NotificationsBell workspaceId={workspace.id} />}
            <AccountMenu name={name} email={me.user.email} />
          </div>
        </header>
        {workspace !== undefined && isManager(workspace.role) ? (
          <RestorePauseNotice workspaceId={workspace.id} />
        ) : null}
        {me.secondFactor?.needed && me.secondFactor.state !== 'working' ? (
          <Suspense>
            <SecondFactorBar userId={me.user.id} />
          </Suspense>
        ) : null}
        <main className="flex flex-1 flex-col">
          {workspace === undefined && pathname !== ACCOUNT_PATH ? <NoWorkspace /> : <Outlet />}
        </main>
      </div>
    </div>
  );
}
