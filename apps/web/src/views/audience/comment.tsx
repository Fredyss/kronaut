import { Button, ConfirmDelete, cn } from '@kronaut/ui';
import { type ReactNode, useId, useState } from 'react';
import { useFormat } from '../../base/locale/format.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { m } from '../../i18n/audience.ts';
import { httpsUrl } from '../../records/posts/destinations.ts';
import { useRemove, useSetDone } from './actions.ts';
import { Hidden } from './hidden.tsx';
import type { AudienceComment, AudiencePost } from './queries.ts';
import type { Rights } from './roles.ts';
import type { CommentState } from './search.ts';

export function commentStateLabel(state: CommentState): string {
  switch (state) {
    case 'new':
      return m.audience_state_new();
    case 'answered':
      return m.audience_state_answered();
    case 'done':
      return m.audience_state_done();
  }
}

interface SaidProps {
  readonly label: ReactNode;
  readonly text: string;
  readonly warnings: AudienceComment['warnings'];
}

// A text clips what its letters draw outside its lines, so it can't cover its neighbours.
function Said({ label, text, warnings }: SaidProps) {
  return (
    <div className="border-l-2 pl-3 text-sm">
      <p className="overflow-hidden text-muted-foreground text-xs">{label}</p>
      <p dir="auto" className="overflow-hidden whitespace-pre-wrap break-words">
        {text}
      </p>
      <Hidden warnings={warnings} />
    </div>
  );
}

function Above({ under }: { readonly under: NonNullable<AudienceComment['under']> }) {
  const name = under.own ? m.audience_channel_itself() : (under.authorName ?? m.audience_someone());
  const label = (
    <>
      {m.audience_under()} <bdi>{name}</bdi>:
    </>
  );
  return <Said label={label} text={under.text} warnings={under.warnings} />;
}

interface ActionsProps {
  readonly workspaceId: string;
  readonly comment: AudienceComment;
  readonly network: string;
  readonly url: string | null;
  readonly rights: Rights;
  readonly describedBy: string;
}

function Actions({ workspaceId, comment, network, url, rights, describedBy }: ActionsProps) {
  const [asking, setAsking] = useState(false);
  const done = useSetDone(workspaceId, comment);
  const remove = useRemove(workspaceId, comment.id);
  const isDone = comment.state === 'done';
  return (
    <div className="flex flex-wrap items-center gap-2">
      {url === null ? null : (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-describedby={describedBy}
          className="text-sm underline underline-offset-4"
        >
          {m.audience_open({ network })}
        </a>
      )}
      {rights.done && comment.state !== 'answered' ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-describedby={describedBy}
          disabled={done.isPending}
          onClick={() => done.mutate(!isDone)}
        >
          {isDone ? m.audience_mark_undone() : m.audience_mark_done()}
        </Button>
      ) : null}
      {rights.remove && !asking ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-describedby={describedBy}
          onClick={() => setAsking(true)}
        >
          {m.audience_remove_ask()}
        </Button>
      ) : null}
      {asking ? (
        <ConfirmDelete
          title={m.audience_remove_title()}
          body={m.audience_remove_body({ network })}
          keepLabel={m.audience_remove_keep()}
          confirmLabel={m.audience_remove()}
          pending={remove.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() => remove.mutate(undefined, { onError: () => setAsking(false) })}
        />
      ) : null}
    </div>
  );
}

interface CommentProps {
  readonly workspaceId: string;
  readonly comment: AudienceComment;
  readonly post: AudiencePost | undefined;
  readonly rights: Rights;
}

export function Comment({ workspaceId, comment, post, rights }: CommentProps) {
  const format = useFormat(null);
  const textId = useId();
  const network = providerUi(post?.provider ?? '').name();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="flex flex-wrap items-baseline gap-x-2 text-muted-foreground text-xs">
        <bdi className="overflow-hidden break-all font-medium text-foreground text-sm">
          {comment.authorName ?? m.audience_someone()}
        </bdi>
        <time dateTime={comment.writtenAt}>{format(comment.writtenAt)}</time>
        <span
          className={cn(
            'rounded-full px-2 py-0.5',
            comment.state === 'new' ? 'bg-waiting text-black' : 'bg-secondary text-foreground',
          )}
        >
          {commentStateLabel(comment.state)}
        </span>
        {comment.changed ? <span>{m.audience_changed()}</span> : null}
      </p>
      {comment.under === null ? null : <Above under={comment.under} />}
      <p id={textId} dir="auto" className="overflow-hidden whitespace-pre-wrap break-words">
        {comment.text}
      </p>
      <Hidden warnings={comment.warnings} />
      {comment.answers.map((answer) => (
        <Said
          key={answer.id}
          label={
            <>
              {m.audience_answer()}{' '}
              <time dateTime={answer.writtenAt}>{format(answer.writtenAt)}</time>
            </>
          }
          text={answer.text}
          warnings={answer.warnings}
        />
      ))}
      <Actions
        workspaceId={workspaceId}
        comment={comment}
        network={network}
        url={httpsUrl(post?.url ?? null)}
        rights={rights}
        describedBy={textId}
      />
    </div>
  );
}
