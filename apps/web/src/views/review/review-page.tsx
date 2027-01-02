import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useRouter } from '@tanstack/react-router';
import { useEffect, useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { useLocale } from '../../base/locale/context.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m as appText, type Locale, loadLocale } from '../../base/locale/i18n.ts';
import { LocaleSelect } from '../../base/locale/select.tsx';
import { m } from '../../i18n/review.ts';
import { dropLink, heldLink } from './drafts.ts';
import { PostCard } from './post-card.tsx';
import { Retryable } from './retryable.tsx';
import {
  canDecideNow,
  openQuery,
  postsQuery,
  type ReviewSession,
  refreshReview,
  sessionQuery,
  tokenFrom,
} from './reviewer-queries.ts';
import { VerifyPanel } from './verify-panel.tsx';

// A switch builds the page again, so these outlive it: the language the page turned to by itself, and whether the
// reviewer has picked another one. From then on no link changes it.
let ownLanguage: Locale | null = null;
let picked = false;

function useLinkLanguage(session: ReviewSession | undefined): void {
  const { locale, choose } = useLocale();
  const language = session?.language ?? null;
  useEffect(() => {
    ownLanguage ??= locale;
    if (ownLanguage !== locale) picked = true;
    if (language === null || language === locale || picked) return;
    let live = true;
    loadLocale(language).then(
      () => {
        if (!live) return;
        ownLanguage = language;
        choose(language);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [language, locale, choose]);
}

function useArrivedLink() {
  const location = useLocation();
  const router = useRouter();
  const arrived = tokenFrom(location.hash);
  const [link, setLink] = useState(() => heldLink(arrived));
  const [seen, setSeen] = useState(arrived);
  if (arrived !== seen) {
    setSeen(arrived);
    if (arrived !== null) setLink(heldLink(arrived));
  }
  useEffect(() => {
    if (location.hash !== '') router.history.replace(location.pathname);
  }, [location.hash, location.pathname, router]);
  return link;
}

interface SessionRead {
  readonly isError: boolean;
  readonly isFetching: boolean;
}

function useOpenedSession() {
  const client = useApiClient();
  const link = useArrivedLink();
  const open = useQuery(openQuery(client, link));
  const ready = link === null || open.isSuccess;
  useEffect(() => {
    if (open.isSuccess) dropLink();
  }, [open.isSuccess]);
  const session = useQuery({ ...sessionQuery(client), enabled: ready, retry: false });
  const closed = isUnauthenticated(open.error) || (ready && session.data === null);
  const current = ready ? (session.data ?? undefined) : undefined;
  const openFailed = open.isError && !closed;
  const retryOpen = () => void open.refetch();
  // Read here on every render, because a query only tells its component about what that has read before.
  const read: SessionRead = { isError: session.isError, isFetching: session.isFetching };
  const opening = !ready && open.isPending;
  return { session, read, current, closed, openFailed, retryOpen, opening };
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

function Outdated() {
  const queryClient = useQueryClient();
  return (
    <Retryable text={m.review_refresh_failed()} onRetry={() => void refreshReview(queryClient)} />
  );
}

function Posts({ session, read }: { readonly session: ReviewSession; readonly read: SessionRead }) {
  const client = useApiClient();
  const posts = useQuery(postsQuery(client));
  if (posts.data === undefined) {
    if (!posts.isError) return <Message body={appText.loading()} />;
    return <Retryable text={m.review_load_failed()} onRetry={() => void posts.refetch()} />;
  }
  // What a refused read means is known once the session has answered.
  const outdated = read.isError || (posts.isError && !read.isFetching) ? <Outdated /> : null;
  if (posts.data.length === 0) {
    return (
      <>
        {outdated}
        <Message body={m.review_empty()} />
      </>
    );
  }
  const verified = canDecideNow(session, Date.now());
  const deciding =
    session.canDecide && posts.data.some((post) => post.approval?.policyAllows === true);
  return (
    <>
      {outdated}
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
  const { session, read, current, closed, openFailed, retryOpen, opening } = state;
  if (closed) return <Message title={m.review_closed_title()} body={m.review_closed_body()} />;
  if (openFailed) return <Retryable text={m.review_open_failed()} onRetry={retryOpen} />;
  if (opening) return <Message body={m.review_opening()} />;
  if (current) return <Posts session={current} read={read} />;
  if (session.isError) {
    return <Retryable text={m.review_load_failed()} onRetry={() => void session.refetch()} />;
  }
  return <Message body={appText.loading()} />;
}

export function ReviewPage() {
  const state = useOpenedSession();
  useLinkLanguage(state.current);
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-6 p-6">
      <Header session={state.current} />
      <Body state={state} />
    </main>
  );
}
