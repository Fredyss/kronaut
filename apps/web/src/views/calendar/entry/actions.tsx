import { useQueryClient } from '@tanstack/react-query';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { lazy, type ReactNode, Suspense, useMemo, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import type { SlotSearch } from '../../../composer/compose/search.ts';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { type EntryActions, EntryActionsContext, type EntryDialog } from './menu.tsx';

const load = () => import('../../../actions/post-actions/entry-actions.tsx');
const DeleteDialog = lazy(() => load().then((module) => ({ default: module.DeleteDialog })));
const PreviewDialog = lazy(() => load().then((module) => ({ default: module.PreviewDialog })));
const ComposeDialog = lazy(() => load().then((module) => ({ default: module.ComposeDialog })));
const ShareDialog = lazy(() =>
  import('../../../actions/review-links/share-dialog.tsx').then((module) => ({
    default: module.ShareDialog,
  })),
);

const route = getRouteApi('/app/');

type Shown =
  | { readonly dialog: EntryDialog; readonly post: PostSummary }
  | {
      readonly dialog: 'share';
      readonly postIds: readonly string[];
      readonly onShared: (() => void) | undefined;
    };

interface ProviderProps {
  readonly workspaceId: string;
  readonly role: string;
  readonly children: ReactNode;
}

export function EntryActionsProvider({ workspaceId, role, children }: ProviderProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [shown, setShown] = useState<Shown | null>(null);
  const actions = useMemo<EntryActions>(() => {
    const open = (postId: string, slot: SlotSearch = {}) =>
      navigate({
        to: '/',
        search: (current) => ({ ...current, compose: postId, ...slot }),
        state: { composeHere: true },
        resetScroll: false,
      });
    return {
      role,
      show: (dialog, post) => setShown({ dialog, post }),
      duplicate: (post, slot) => {
        void load().then((module) =>
          module.duplicatePost({
            client,
            queryClient,
            workspaceId,
            postId: post.id,
            open: (copyId) => open(copyId, slot),
          }),
        );
      },
      edit: (post) => void open(post.id),
      share: (postIds, onShared) => setShown({ dialog: 'share', postIds, onShared }),
    };
  }, [client, queryClient, navigate, workspaceId, role]);
  const close = () => setShown(null);
  return (
    <EntryActionsContext.Provider value={actions}>
      {children}
      {shown === null ? null : (
        <Suspense fallback={null}>
          <ShownDialog workspaceId={workspaceId} shown={shown} onClose={close} />
        </Suspense>
      )}
    </EntryActionsContext.Provider>
  );
}

function ShownDialog({
  workspaceId,
  shown,
  onClose,
}: {
  readonly workspaceId: string;
  readonly shown: Shown;
  onClose(): void;
}) {
  switch (shown.dialog) {
    case 'share':
      return (
        <ShareDialog
          workspaceId={workspaceId}
          postIds={shown.postIds}
          onClose={onClose}
          onShared={shown.onShared}
        />
      );
    case 'delete':
      return (
        <DeleteDialog
          workspaceId={workspaceId}
          post={shown.post}
          onClose={onClose}
          onDeleted={onClose}
        />
      );
    case 'preview':
      return <PreviewDialog workspaceId={workspaceId} postId={shown.post.id} onClose={onClose} />;
  }
}

export function CalendarCompose({ workspaceId, role }: Omit<ProviderProps, 'children'>) {
  const { compose, at, tz, ...rest } = route.useSearch();
  const navigate = route.useNavigate();
  if (compose === undefined) return null;
  return (
    <Suspense fallback={null}>
      <ComposeDialog
        workspaceId={workspaceId}
        role={role}
        at={at}
        tz={tz}
        postId={compose === 'new' ? undefined : compose}
        onClose={() => void navigate({ search: rest, replace: true, resetScroll: false })}
      />
    </Suspense>
  );
}
