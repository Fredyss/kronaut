import { Button } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useRouter } from '@tanstack/react-router';
import { useEffect, useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { useLocale } from '../../base/locale/context.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m as appText, type Locale, loadLocale } from '../../base/locale/i18n.ts';
import { LocaleSelect } from '../../base/locale/select.tsx';
import { m } from '../../i18n/review.ts';
import { dropToken, heldToken } from './drafts.ts';
import { PostCard } from './post-card.tsx';
import {
  canDecideNow,
  openQuery,
  postsQuery,
  type ReviewSession,
  sessionQuery,
  tokenFrom,
} from './reviewer-queries.ts';
import { VerifyPanel } from './verify-panel.tsx';

// A switch builds the page again, so these outlive it: the link's language comes once per page load, and not at all when
// the reviewer has picked one before its texts were there.
let startedIn: Locale | null = null;
let linkLanguageApplied = false;

function useLinkLanguage(session: ReviewSession | undefined): void {
  const { locale, choose } = useLocale();
  const language = session?.language ?? null;
  useEffect(() => {
    startedIn ??= locale;
    if (startedIn !== locale) linkLanguageApplied = true;
    if (language === null || linkLanguageApplied) return;
    let live = true;
    loadLocale(language).then(
      () => {
        if (!live) return;
        linkLanguageApplied = true;
        if (language !== locale) choose(language);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [language, locale, choose]);
}

function useOpenedSession() {
  const client = useApiClient();
  const location = useLocation();
  const router = useRouter();
  const [token] = useState(() => heldToken(tokenFrom(location.hash)));
  useEffect(() => {
    if (location.hash !== '') router.history.replace(location.pathname);
  }, [location.hash, location.pathname, router]);
  const open = useQuery({ ...openQuery(client, token ?? ''), enabled: token !== null });
  const ready = token === null || open.isSuccess;
  useEffect(() => {
    if (open.isSuccess || isUnauthenticated(open.error)) dropToken();
  }, [open.isSuccess, open.error]);
  const session = useQuery({ ...sessionQuery(client), enabled: ready, retry: false });
  const closed = isUnauthenticated(open.error) || isUnauthenticated(session.error);
  const openFailed = open.isError && !closed;
  const retryOpen = () => void open.refetch();
  return { session, closed, openFailed, retryOpen, opening: token !== null && open.isPending };
}

function Header({ session }: { readonly session: ReviewSession | undefined }) {
  const format = useFormat(null);
  const languageId = useId();
  const date = session === undefined ? null : format(session.expiresAt);
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-muted-foreground text-sm">{appText.app_name()}</p>
        <h1 className="font-semibold text-2xl tracking-tight">{m.review_title()}</h1>
        {date === null ? null : (
          <p className="wrap-anywhere text-muted-foreground text-sm">
            {session?.inviteeName
              ? m.review_greeting({ name: session.inviteeName, date })
              : m.review_intro({ date })}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={languageId} className="text-muted-foreground text-sm">
          {m.review_language()}
        </label>
        <LocaleSelect id={languageId} />
      </div>
    </header>
  );
}

function Message({ title, body }: { readonly title?: string; readonly body: string }) {
  return (
    <div role="status" className="flex flex-col gap-1 rounded-md border bg-card p-6">
      {title === undefined ? null : <h2 className="font-semibold">{title}</h2>}
      <p className="text-muted-foreground text-sm">{body}</p>
    </div>
  );
}

function Retryable({ text, onRetry }: { readonly text: string; readonly onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="text-destructive text-sm">{text}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        {m.review_retry()}
      </Button>
    </div>
  );
}

function Posts({ session }: { readonly session: ReviewSession }) {
  const client = useApiClient();
  const posts = useQuery(postsQuery(client));
  if (posts.isPending) return <Message body={appText.loading()} />;
  if (posts.isError) {
    return <Retryable text={m.review_load_failed()} onRetry={() => void posts.refetch()} />;
  }
  if (posts.data.length === 0) return <Message body={m.review_empty()} />;
  const verified = canDecideNow(session, Date.now());
  const deciding =
    session.canDecide && posts.data.some((post) => post.approval?.policyAllows === true);
  return (
    <>
      {deciding ? <VerifyPanel session={session} /> : null}
      <p className="text-muted-foreground text-sm">
        {m.review_post_count({ count: posts.data.length })}
      </p>
      <ol className="flex flex-col gap-4">
        {posts.data.map((post) => (
          <li key={post.id}>
            <PostCard
              post={post}
              canComment={session.canComment}
              canDecide={session.canDecide}
              verified={verified}
              locked={session.locked}
            />
          </li>
        ))}
      </ol>
    </>
  );
}

function Body({ state }: { readonly state: ReturnType<typeof useOpenedSession> }) {
  const { session, closed, openFailed, retryOpen, opening } = state;
  if (closed) return <Message title={m.review_closed_title()} body={m.review_closed_body()} />;
  if (openFailed) return <Retryable text={m.review_open_failed()} onRetry={retryOpen} />;
  if (opening) return <Message body={m.review_opening()} />;
  if (session.isError) return <Message body={m.review_load_failed()} />;
  if (session.data === undefined) return <Message body={appText.loading()} />;
  return <Posts session={session.data} />;
}

export function ReviewPage() {
  const state = useOpenedSession();
  useLinkLanguage(state.session.data);
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-6 p-6">
      <Header session={state.session.data} />
      <Body state={state} />
    </main>
  );
}
