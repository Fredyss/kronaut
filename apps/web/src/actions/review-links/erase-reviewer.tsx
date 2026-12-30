import type { ReviewLinksErasePreviewResponse } from '@kronaut/sdk';
import { Button, Modal, toast } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import type { Formats } from '../../base/locale/formats.ts';
import { m } from '../../base/locale/i18n.ts';
import { LoadState } from '../../base/ui/load-state.tsx';
import { m as settingsText } from '../../i18n/settings.ts';
import { Confirmed } from '../../records/auth/confirmed.tsx';
import { erasurePreviewQuery, useEraseReviewer } from './erase-writes.ts';
import type { ReviewLink } from './queries.ts';

type Preview = ReviewLinksErasePreviewResponse;

interface RestingPostsProps {
  readonly preview: Preview;
  readonly formats: Formats;
}

function RestingPosts({ preview, formats }: RestingPostsProps) {
  const { posts, scheduledPosts } = preview;
  if (posts.length === 0) return null;
  const more = scheduledPosts - posts.length;
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p>{settingsText.settings_erase_reviewer_posts({ count: scheduledPosts })}</p>
      <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-md border px-3 py-2">
        {posts.map(({ id, excerpt, scheduledAt }) => (
          <li key={id} className="flex flex-wrap justify-between gap-x-3">
            <Link
              to="/posts/$postId"
              params={{ postId: id }}
              className="min-w-0 truncate underline underline-offset-4"
            >
              {excerpt === '' ? settingsText.settings_erase_reviewer_no_text() : excerpt}
            </Link>
            {scheduledAt === null ? null : (
              <span className="text-muted-foreground">
                {formats.stamp.format(new Date(scheduledAt))}
              </span>
            )}
          </li>
        ))}
        {more > 0 ? (
          <li className="text-muted-foreground">
            {settingsText.settings_erase_reviewer_more({ count: more })}
          </li>
        ) : null}
      </ul>
    </div>
  );
}

function Consequences({ id, links }: { readonly id: string; readonly links: number }) {
  return (
    <ul id={id} className="flex list-disc flex-col gap-2 pl-5 text-sm">
      <li>{settingsText.settings_erase_reviewer_links({ count: links })}</li>
      <li>{settingsText.settings_erase_reviewer_votes()}</li>
      <li>{settingsText.settings_erase_reviewer_typed()}</li>
      <li>{settingsText.settings_erase_reviewer_backups()}</li>
    </ul>
  );
}

interface DialogProps extends RestingPostsProps {
  readonly who: string;
  readonly pending: boolean;
  readonly problem: string | null;
  onConfirm(): void;
  onClose(): void;
}

function EraseDialog(props: DialogProps) {
  const { who, preview, formats, pending, problem, onConfirm, onClose } = props;
  const id = useId();
  return (
    <Modal labelledBy={`${id}-title`} describedBy={`${id}-body`} onCancel={onClose}>
      <div className="flex flex-col gap-4">
        <h2 id={`${id}-title`} className="break-words font-medium text-lg">
          {settingsText.settings_erase_reviewer_title({ who })}
        </h2>
        <Consequences id={`${id}-body`} links={preview.reviewLinkIds.length} />
        <RestingPosts preview={preview} formats={formats} />
        {problem === null ? null : (
          <p role="alert" className="text-destructive text-sm">
            {problem}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {settingsText.settings_review_links_keep()}
          </Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={onConfirm}>
            {settingsText.settings_erase_reviewer_confirm()}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

interface EraseReviewerProps {
  readonly workspaceId: string;
  readonly link: ReviewLink;
  readonly formats: Formats;
}

function Erasing({
  workspaceId,
  link,
  formats,
  onClose,
}: EraseReviewerProps & { onClose(): void }) {
  const client = useApiClient();
  const preview = useQuery(erasurePreviewQuery(client, workspaceId, link.id));
  const erase = useEraseReviewer(workspaceId, () => {
    toast(settingsText.settings_erase_reviewer_done());
    onClose();
  });
  const start = () => erase.mutate(link.id);
  if (preview.data === undefined) {
    return preview.isError ? (
      <div className="flex flex-wrap items-center gap-2">
        <LoadState failed />
        <Button type="button" size="sm" variant="outline" onClick={() => void preview.refetch()}>
          {m.write_retry()}
        </Button>
      </div>
    ) : (
      <LoadState failed={false} />
    );
  }
  if (erase.asksPassword) {
    return (
      <Confirmed
        body={settingsText.settings_erase_reviewer_password()}
        onConfirmed={start}
        onClose={() => erase.reset()}
      />
    );
  }
  return (
    <EraseDialog
      who={link.inviteeName ?? link.inviteeEmail}
      preview={preview.data}
      formats={formats}
      pending={erase.isPending}
      problem={erase.problem}
      onConfirm={start}
      onClose={onClose}
    />
  );
}

export function EraseReviewer(props: EraseReviewerProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(true)}>
        {settingsText.settings_erase_reviewer_open()}
      </Button>
      {open ? <Erasing {...props} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
