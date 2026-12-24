import { Button } from '@kronaut/ui';
import { lazy, type RefObject, Suspense, useId, useRef } from 'react';
import { m } from '../../../base/locale/i18n.ts';
import { Icon } from '../../../base/ui/icon.tsx';
import { m as composeText } from '../../../i18n/compose.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Doc } from '../../../records/posts/doc.ts';
import { loadEditor, loadTextLimits } from '../load.ts';
import { effective } from './contents.ts';
import type { PostEditorHandle } from './editor.tsx';
import { type LimitItem, mainOnly, type PartChange, postTypeFor } from './items.ts';
import type { LimitTarget } from './text-limits.tsx';
import type { ContentsState } from './use-contents.ts';

const PostEditor = lazy(loadEditor);
const DelaySelect = lazy(() => import('./delay/delay-select.tsx'));
const ItemCounters = lazy(() =>
  loadTextLimits().then((module) => ({ default: module.ItemCounters })),
);

export function EditorFallback() {
  return (
    <div className="min-h-(--editor-height) text-muted-foreground">
      <span className="font-normal text-sm">{m.loading()}</span>
    </div>
  );
}

type EditorFocus = (handle: RefObject<PostEditorHandle | null>) => void;

interface ItemEditorProps {
  readonly id: string;
  readonly label: string;
  readonly removeLabel: string;
  readonly delayLabel: string;
  readonly item: LimitItem;
  readonly initial: Doc;
  readonly delayMinutes: number | null | undefined;
  readonly pending: boolean;
  readonly targets: readonly LimitTarget[];
  readonly onChange: (change: PartChange) => void;
  readonly onRemove: () => void;
  readonly onEditorFocus: EditorFocus;
}

function ItemEditor(props: ItemEditorProps) {
  const { id, label, removeLabel, item, initial, pending, targets } = props;
  const { delayLabel, delayMinutes = null, onChange, onRemove, onEditorFocus } = props;
  const handle = useRef<PostEditorHandle>(null);
  return (
    <li className="flex flex-col gap-1 border-l-2 pl-4 text-lg leading-snug [--editor-height:3.5rem]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium text-muted-foreground text-sm">{label}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          aria-label={removeLabel}
          onClick={onRemove}
        >
          {m.compose_image_remove()}
        </Button>
      </div>
      <Suspense fallback={null}>
        <DelaySelect
          label={delayLabel}
          value={delayMinutes}
          pending={pending}
          onChange={(value) => onChange({ delayMinutes: value })}
        />
      </Suspense>
      <Suspense fallback={<EditorFallback />}>
        <PostEditor
          ref={handle}
          id={id}
          label={label}
          disabled={pending}
          initial={initial}
          onChange={(doc) => onChange({ doc })}
          onFocus={() => onEditorFocus(handle)}
        />
      </Suspense>
      <Suspense fallback={null}>
        <ItemCounters targets={targets} item={item} />
      </Suspense>
    </li>
  );
}

interface ItemsSectionProps {
  readonly state: ContentsState;
  readonly targets: readonly LimitTarget[];
  readonly pending: boolean;
  readonly onEditorFocus: EditorFocus;
}

export function ItemsSection({ state, targets, pending, onEditorFocus }: ItemsSectionProps) {
  const prefix = useId();
  const { items } = state;
  const tab = state.active ?? '';
  const { comment } = items;
  const shared = { pending, targets, onEditorFocus };
  if (items.replies.length === 0 && comment === null) return null;
  return (
    <ol className="flex flex-col gap-6">
      {items.replies.map((reply, index) => (
        <ItemEditor
          key={`${tab}-${reply.id}`}
          {...shared}
          id={`${prefix}-${reply.id}`}
          label={composeText.compose_reply_label({ position: index + 1 })}
          removeLabel={composeText.compose_remove_reply({ position: index + 1 })}
          item={{ kind: 'thread', position: index + 1 }}
          delayLabel={composeText.compose_reply_delay({ position: index + 1 })}
          initial={reply.doc}
          delayMinutes={reply.delayMinutes}
          onChange={(change) => items.setReply(reply.id, change)}
          onRemove={() => items.removeReply(reply.id)}
        />
      ))}
      {comment === null ? null : (
        <ItemEditor
          key={`${tab}-comment`}
          {...shared}
          id={`${prefix}-comment`}
          label={composeText.compose_comment_label()}
          removeLabel={composeText.compose_remove_comment()}
          item={{ kind: 'comment' }}
          delayLabel={composeText.compose_comment_delay()}
          initial={comment.doc}
          delayMinutes={comment.delayMinutes}
          onChange={items.setComment}
          onRemove={items.removeComment}
        />
      )}
    </ol>
  );
}

interface AddButtonProps {
  readonly label: string;
  readonly pending: boolean;
  onAdd(): void;
}

function AddButton({ label, pending, onAdd }: AddButtonProps) {
  return (
    <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={onAdd}>
      <Icon>
        <path d="M12 5v14M5 12h14" />
      </Icon>
      {label}
    </Button>
  );
}

export function ItemActions({ state, pending }: Pick<ItemsSectionProps, 'state' | 'pending'>) {
  const { items } = state;
  return (
    <>
      {items.canReply ? (
        <AddButton
          label={composeText.compose_add_reply()}
          pending={pending}
          onAdd={items.addReply}
        />
      ) : null}
      {items.canComment ? (
        <AddButton
          label={composeText.compose_add_comment()}
          pending={pending}
          onAdd={items.addComment}
        />
      ) : null}
    </>
  );
}

function mainOnlyChannels(state: ContentsState): Channel[] {
  return state.tabs.filter((channel) => {
    if (state.active !== null && channel.id !== state.active) return false;
    const postType = postTypeFor(channel, state.mediaFor(channel.id));
    return postType !== undefined && mainOnly(postType, effective(state.contents, channel.id));
  });
}

export function MainOnlyNotes({ state }: { readonly state: ContentsState }) {
  const channels = mainOnlyChannels(state);
  if (channels.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 text-muted-foreground text-sm">
      {channels.map((channel) => (
        <li key={channel.id}>{composeText.compose_main_only({ channel: channel.displayName })}</li>
      ))}
    </ul>
  );
}
