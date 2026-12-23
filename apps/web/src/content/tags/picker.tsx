import { postsTagsReplace, tagsCreate } from '@kronaut/sdk';
import { cn, Label, toast } from '@kronaut/ui';
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import type { Says } from '../../base/api/write-failure.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { m } from '../../base/locale/i18n.ts';
import { type Post, postsKey } from '../../records/posts/queries.ts';
import { TagDot } from './dots.tsx';
import { Options } from './options.tsx';
import {
  FIRST_COLOR,
  MAX_POST_TAGS,
  type PostTag,
  TAG_NAME_MAX,
  TAG_SAYS,
  type TagOption,
  tagError,
  tagOptions,
  tagsKey,
  tagsQuery,
} from './tags.ts';

// Routes import tag code from here, not its files, so it all stays in this one budgeted chunk.
export { TagDots } from './dots.tsx';
export {
  TAG_COLORS,
  TAG_NAME_MAX,
  TAG_SAYS,
  type Tag,
  type TagColor,
  tagsKey,
  tagsQuery,
} from './tags.ts';

function reportFailure(error: unknown): void {
  if (errorStatus(error) !== 401) toast(tagError(error), 'destructive');
}

type TagsQuery = ReturnType<typeof tagsQuery>;

async function existingTag(queryClient: QueryClient, query: TagsQuery, name: string) {
  const tags = await queryClient.fetchQuery({ ...query, staleTime: 0 }).catch(() => []);
  return tags.find((tag) => tag.name.toLowerCase() === name.toLowerCase());
}

const CREATE_SAYS: Says = {
  ...TAG_SAYS,
  details: { out_of_scope: () => m.tags_out_of_scope() },
};

export function useCreateTag(workspaceId: string) {
  const queryClient = useQueryClient();
  // The picker outlives each create, so the key needs a time limit. Tag names are unique, so a
  // re-create after the window is refused with tag_exists; when the list shows that tag (a member
  // restricted to some posts sees only tags in use), it is the answer, else the refusal stands.
  return useKeyedWrite(
    {
      kind: 'repeatable-create',
      request: (name: string) => ({ path: { workspaceId }, body: { name, color: FIRST_COLOR } }),
      route: async (client, keyed) => {
        try {
          return await tagsCreate({ client, ...keyed });
        } catch (error) {
          if (errorCode(error) !== 'tag_exists') throw error;
          const known = await existingTag(
            queryClient,
            tagsQuery(client, workspaceId),
            keyed.body.name,
          );
          if (known === undefined) throw error;
          return { data: known };
        }
      },
    },
    { refresh: () => [tagsKey(workspaceId)], report: 'toast', says: CREATE_SAYS },
  );
}

function Chip({
  tag,
  onRemove,
}: {
  readonly tag: PostTag;
  readonly onRemove: (() => void) | undefined;
}) {
  return (
    <li className="flex max-w-full items-center gap-1.5 rounded-full bg-secondary px-2 py-0.5 text-sm">
      <TagDot color={tag.color} />
      <span className="truncate">{tag.name}</span>
      {onRemove === undefined ? null : (
        <button
          type="button"
          aria-label={m.tags_remove({ name: tag.name })}
          onClick={onRemove}
          className="rounded-full px-1 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
    </li>
  );
}

export interface TagPickerProps {
  readonly workspaceId: string;
  readonly value: readonly PostTag[];
  onChange(tags: readonly PostTag[]): void;
  onCreating?(creating: boolean): void;
  readonly editable: boolean;
  readonly disabled?: boolean | undefined;
  readonly inline?: boolean;
}

function useTagInput({
  workspaceId,
  value,
  onChange,
  onCreating,
  disabled = false,
}: TagPickerProps) {
  const client = useApiClient();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const tags = useQuery(tagsQuery(client, workspaceId));
  const create = useCreateTag(workspaceId);
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => onCreating?.(create.isPending), [create.isPending, onCreating]);
  const full = value.length >= MAX_POST_TAGS;
  const options = tagOptions(tags.data ?? [], value, query);
  const shown = open && !disabled && !full && (options.length > 0 || query !== '');

  const addCreated = (tag: PostTag) => {
    const current = latest.current;
    if (current.length >= MAX_POST_TAGS || current.some((chosen) => chosen.id === tag.id)) return;
    onChange([...current, tag]);
  };
  const pick = (option: TagOption) => {
    if (option.kind === 'create' && create.isPending) return;
    setQuery('');
    setActive(0);
    if (option.kind === 'tag') return onChange([...value, option.tag]);
    create.mutate(option.name, { onSuccess: addCreated });
  };
  const step = (by: number) => {
    setOpen(true);
    if (options.length > 0) setActive((active + by + options.length) % options.length);
  };
  const removeLast = (event: KeyboardEvent<HTMLInputElement>) => {
    if (query === '' && !event.repeat && value.length > 0) onChange(value.slice(0, -1));
  };
  const keys: Readonly<Record<string, () => void>> = {
    ArrowDown: () => step(1),
    ArrowUp: () => step(-1),
    Enter: () => {
      const option = options[active];
      if (shown && option !== undefined) pick(option);
    },
    Escape: () => setOpen(false),
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') return removeLast(event);
    const key = keys[event.key];
    if (key === undefined || (event.key === 'Escape' && !shown)) return;
    event.preventDefault();
    event.stopPropagation();
    key();
  };
  const onQuery = (next: string) => {
    setQuery(next);
    setActive(0);
    setOpen(true);
  };
  return { query, onQuery, setOpen, active, options, shown, full, pick, onKeyDown };
}

function TagInput(props: TagPickerProps) {
  const id = useId();
  const listId = `${id}-list`;
  const hintId = `${id}-hint`;
  const { query, onQuery, setOpen, active, options, shown, full, pick, onKeyDown } =
    useTagInput(props);
  return (
    <div className={cn('relative flex flex-col gap-2', props.inline && 'min-w-48 flex-1')}>
      <Label htmlFor={id} className={cn(props.inline && 'sr-only')}>
        {m.tags_add()}
      </Label>
      <input
        id={id}
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && options.length > 0 ? `${listId}-${active}` : undefined}
        aria-describedby={full ? hintId : undefined}
        autoComplete="off"
        maxLength={TAG_NAME_MAX}
        disabled={props.disabled}
        readOnly={full}
        value={query}
        onChange={(event) => onQuery(event.currentTarget.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        placeholder={props.inline ? m.tags_add() : undefined}
        className={cn(
          'h-10 w-full rounded-md text-sm focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50',
          props.inline
            ? 'px-2 placeholder:text-muted-foreground'
            : 'border border-input bg-card px-3',
        )}
      />
      {shown ? <Options id={listId} options={options} active={active} onPick={pick} /> : null}
      {full ? (
        <p id={hintId} className="text-muted-foreground text-sm">
          {m.tags_full({ count: MAX_POST_TAGS })}
        </p>
      ) : null}
    </div>
  );
}

export function TagPicker(props: TagPickerProps) {
  const { value, onChange, editable, disabled = false, inline = false } = props;
  const remove = (id: string) => onChange(value.filter((tag) => tag.id !== id));
  return (
    <section
      aria-label={m.tags_label()}
      className={cn('flex gap-2', inline ? 'flex-wrap items-center border-t pt-3' : 'flex-col')}
    >
      <h2 className={cn('font-medium text-sm', inline && 'text-muted-foreground')}>
        {m.tags_label()}
      </h2>
      {value.length === 0 && !editable ? (
        <p className="text-muted-foreground text-sm">{m.tags_none()}</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5 empty:hidden">
          {value.map((tag) => (
            <Chip
              key={tag.id}
              tag={tag}
              onRemove={editable && !disabled ? () => remove(tag.id) : undefined}
            />
          ))}
        </ul>
      )}
      {editable ? <TagInput {...props} /> : null}
    </section>
  );
}

export function useSavePostTags(workspaceId: string, post: Post) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('replace');
  return useMutation({
    scope: { id: `post-tags:${post.id}` },
    mutationFn: async (tags: readonly PostTag[]) => {
      const postId = post.id;
      const body = { tagIds: tags.map((tag) => tag.id) };
      const path = { workspaceId, postId };
      await key.send({ path, body }, (keyed) => postsTagsReplace({ client, ...keyed }));
    },
    onSuccess: () => key.done(),
    onError: (error) => {
      key.failed(error);
      reportFailure(error);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: postsKey(workspaceId) }),
        queryClient.invalidateQueries({ queryKey: tagsKey(workspaceId) }),
      ]),
  });
}

export function PostTags({
  workspaceId,
  post,
  editable,
}: {
  readonly workspaceId: string;
  readonly post: Post;
  readonly editable: boolean;
}) {
  const save = useSavePostTags(workspaceId, post);
  return (
    <TagPicker
      workspaceId={workspaceId}
      value={save.isPending ? (save.variables ?? post.tags) : post.tags}
      onChange={save.mutate}
      editable={editable}
    />
  );
}
