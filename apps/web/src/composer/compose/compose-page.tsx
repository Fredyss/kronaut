import { buttonVariants, cn, toast } from '@kronaut/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { Icon } from '../../base/ui/icon.tsx';
import { m as composeText } from '../../i18n/compose.ts';
import { DRAFT_ROLES, editableBy } from '../../records/posts/permissions.ts';
import type { Post } from '../../records/posts/queries.ts';
import { ChannelsFieldset } from './channels/channel-picker.tsx';
import { useGroupPreset } from './channels/group-preset.ts';
import { ComposeBar } from './compose-bar.tsx';
import { ConsentSection } from './consent/consent-section.tsx';
import { ContentSection } from './content/content-section.tsx';
import { PreviewPane } from './content/preview-pane.tsx';
import { Discard, useLeaveGuard } from './leave-guard.tsx';
import { type OpenedPostData, openedPostQuery } from './opened-post.ts';
import { startImageQuery } from './start-image.ts';
import { type ComposeStart, useComposeForm } from './use-compose-form.ts';

export { PostEdit } from './post-edit.tsx';

const TagPicker = lazy(() =>
  import('../../content/tags/picker.tsx').then((module) => ({ default: module.TagPicker })),
);

const route = getRouteApi('/app/compose');
const NOT_STORED: ReadonlySet<string> = new Set();

export interface ComposeFormProps extends ComposeStart {
  readonly workspaceId: string;
  readonly role: string;
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined;
  readonly onPendingChange?: ((pending: boolean) => void) | undefined;
  readonly onReload?: (() => void) | undefined;
}

type FormState = ReturnType<typeof useComposeForm>;

interface WriteColumnProps {
  readonly workspaceId: string;
  readonly role: string;
  readonly form: FormState;
  readonly stored: ReadonlySet<string> | undefined;
  readonly limitsId: string;
  readonly consentId: string;
}

function WriteColumn(props: WriteColumnProps) {
  const { workspaceId, role, form, stored, limitsId, consentId } = props;
  const { channels, list, content, pending } = form;
  const fresh = stored === undefined;
  const preset = useGroupPreset(workspaceId, { fresh, list, content, pending });
  return (
    <div className="flex w-full max-w-4xl flex-col gap-7">
      <ChannelsFieldset
        workspaceId={workspaceId}
        channels={channels.data}
        failed={channels.isError}
        mediaFor={content.mediaFor}
        customized={(id) => content.contents.customized.has(id)}
        stored={stored ?? NOT_STORED}
        selected={form.selected}
        setSelected={form.setSelected}
        sources={form.picks.sources}
        setSources={form.picks.setSources}
        onGroup={preset.pick}
        onByHand={preset.byHand}
        pending={pending}
      />
      <ContentSection
        workspaceId={workspaceId}
        state={content}
        preset={preset}
        flagged={form.flagged}
        pending={pending}
        limitsId={limitsId}
        onIssuesChange={form.setLimitFlags}
      />
      <ConsentSection id={consentId} consent={form.consent} pending={pending} />
      <Suspense fallback={null}>
        <TagPicker
          inline
          workspaceId={workspaceId}
          value={form.tags.value}
          onChange={form.tags.set}
          onCreating={form.tags.setCreating}
          editable={DRAFT_ROLES.has(role)}
          disabled={pending}
        />
      </Suspense>
    </div>
  );
}

export function ComposeForm(props: ComposeFormProps) {
  const { workspaceId, role, onDirtyChange, onPendingChange, onReload, ...start } = props;
  const form = useComposeForm(workspaceId, start);
  const { dirty, pending } = form;
  const [previewing, setPreviewing] = useState(false);
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);
  useEffect(() => onPendingChange?.(pending), [pending, onPendingChange]);
  const limitsId = useId();
  const consentId = useId();
  const showConsent = () => {
    flushSync(() => setPreviewing(false));
    document.getElementById(consentId)?.focus();
  };

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={form.onSubmit} noValidate>
      <div className="min-h-0 flex-1 overflow-y-auto max-lg:mt-(--compose-head) lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden xl:grid-cols-[minmax(0,1fr)_28.75rem]">
        <div
          className={cn(
            'min-w-0 px-(--compose-pad) pt-2 pb-10 lg:mt-(--compose-head) lg:overflow-y-auto lg:pt-4',
            previewing && 'max-lg:hidden',
          )}
        >
          <WriteColumn
            workspaceId={workspaceId}
            role={role}
            form={form}
            stored={start.opened?.form.stored}
            limitsId={limitsId}
            consentId={consentId}
          />
        </div>
        <div
          className={cn(
            'min-w-0 lg:overflow-y-auto lg:border-l lg:bg-card lg:pt-(--compose-side-head,0px)',
            previewing || 'max-lg:hidden',
          )}
        >
          <PreviewPane state={form.content} />
        </div>
      </div>
      <ComposeBar
        workspaceId={workspaceId}
        form={form}
        role={role}
        opened={start.opened}
        limitsId={limitsId}
        onReload={onReload}
        preview={{ on: previewing, toggle: () => setPreviewing(!previewing) }}
        onShowConsent={showConsent}
      />
    </form>
  );
}

function FormLoading() {
  return (
    <p className="mt-(--compose-head) px-(--compose-pad) pt-4 text-muted-foreground text-sm">
      {m.loading()}
    </p>
  );
}

// Without its image the form is still a new post, so it opens and says what is missing.
function ImageStartForm({ mediaId, ...form }: ComposeFormProps & { readonly mediaId: string }) {
  const client = useApiClient();
  const image = useQuery(startImageQuery(client, form.workspaceId, mediaId));
  const missing = image.data === null;
  useEffect(() => {
    if (missing) toast(composeText.compose_start_image_failed(), 'destructive');
  }, [missing]);
  if (image.data === undefined) return <FormLoading />;
  return <ComposeForm {...form} image={image.data ?? undefined} />;
}

export interface EditFormProps {
  readonly workspaceId: string;
  readonly role: string;
  readonly postId: string;
  readonly at?: string | undefined;
  readonly tz?: string | undefined;
  readonly onDone?: ComposeStart['onDone'];
  readonly onDirtyChange?: ComposeFormProps['onDirtyChange'];
  readonly onPendingChange?: ComposeFormProps['onPendingChange'];
}

function usableOpened(role: string, data: OpenedPostData | undefined) {
  if (data === undefined || !editableBy(role, data.post)) return null;
  return data.result.ok ? { ...data, form: data.result.form } : null;
}

export function EditForm({ postId, ...form }: EditFormProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [loads, setLoads] = useState(0);
  const scope = { client, queryClient, workspaceId: form.workspaceId };
  const load = useQuery(openedPostQuery(scope, postId, loads));
  const opened = usableOpened(form.role, load.data);
  const refused = load.isError || (load.data !== undefined && opened === null);
  useEffect(() => {
    if (refused) void navigate({ to: '/posts/$postId', params: { postId }, replace: true });
  }, [refused, navigate, postId]);
  if (opened === null) return <FormLoading />;
  return (
    <ComposeForm
      key={`${postId}:${loads}`}
      {...form}
      opened={opened}
      onReload={() => setLoads((count) => count + 1)}
    />
  );
}

interface GuardedFormProps {
  readonly workspaceId: string;
  readonly role: string;
  readonly at: string | undefined;
  readonly tz: string | undefined;
  readonly post: string | undefined;
  readonly image: string | undefined;
}

function GuardedForm({ workspaceId, role, at, tz, post, image }: GuardedFormProps) {
  const navigate = useNavigate();
  const saved = useRef<Post | null>(null);
  const guard = useLeaveGuard(() => {
    if (saved.current === null) return;
    void navigate({ to: '/posts/$postId', params: { postId: saved.current.id } });
  });
  const form = {
    workspaceId,
    role,
    onDirtyChange: guard.setDirty,
    onPendingChange: guard.setSaving,
    onDone: (done: Post) => {
      saved.current = done;
      guard.leave();
    },
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div inert={guard.prompt} className="flex min-h-0 flex-1 flex-col">
        {post !== undefined ? (
          <EditForm {...form} postId={post} />
        ) : image !== undefined ? (
          <ImageStartForm {...form} at={at} tz={tz} mediaId={image} />
        ) : (
          <ComposeForm {...form} at={at} tz={tz} />
        )}
      </div>
      {guard.prompt ? <Discard onKeep={guard.keep} onDiscard={guard.leave} /> : null}
    </div>
  );
}

function BackLink({ post }: { readonly post: string | undefined }) {
  const props = {
    'aria-label': composeText.compose_back(),
    title: composeText.compose_back(),
    className: buttonVariants({
      variant: 'ghost',
      size: 'icon',
      className: 'pointer-events-auto -ml-3',
    }),
  };
  const arrow = (
    <Icon>
      <path d="M19 12H5m6-6-6 6 6 6" />
    </Icon>
  );
  return post === undefined ? (
    <Link to="/" {...props}>
      {arrow}
    </Link>
  ) : (
    <Link to="/posts/$postId" params={{ postId: post }} {...props}>
      {arrow}
    </Link>
  );
}

export function ComposePage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  const { at, tz, post, image } = route.useSearch();
  return (
    <section className="compose-frame wrap-break-word relative flex w-full flex-1 flex-col [--compose-bar-bottom:calc(4rem+env(safe-area-inset-bottom))] md:[--compose-bar-bottom:0px] lg:h-[calc(100svh-3.5rem)] lg:flex-none">
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-(--compose-head) items-center gap-1 px-(--compose-pad)">
        <BackLink post={post} />
        <h1 className="font-semibold text-xl tracking-tight">
          {post === undefined ? composeText.compose_title() : m.post_edit_title()}
        </h1>
      </header>
      {workspace === undefined ? null : (
        <GuardedForm
          key={post ?? image ?? 'new'}
          workspaceId={workspace.id}
          role={workspace.role}
          at={at}
          tz={tz}
          post={post}
          image={image}
        />
      )}
    </section>
  );
}
