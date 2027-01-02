import { Button, ConfirmDelete, toast } from '@kronaut/ui';
import { useState } from 'react';
import type { Formats } from '../../base/locale/formats.ts';
import { m as sharingText } from '../../i18n/sharing.ts';
import { EraseReviewer } from './erase-reviewer.tsx';
import type { ReviewLink } from './queries.ts';
import { useRevokeReviewLink } from './writes.ts';

function statusText(status: ReviewLink['status']): string {
  switch (status) {
    case 'active':
      return sharingText.review_links_active();
    case 'expired':
      return sharingText.review_links_expired();
    case 'revoked':
      return sharingText.review_links_revoked();
  }
}

function rightsText(link: ReviewLink): string {
  if (link.canDecide && link.canComment) return sharingText.review_links_can_decide();
  if (link.canDecide) return sharingText.review_links_can_decide_only();
  if (link.canComment) return sharingText.review_links_can_comment();
  return sharingText.review_links_read_only();
}

function endText(link: ReviewLink, at: (iso: string) => string): string {
  if (link.status === 'revoked' && link.revokedAt !== null) {
    return sharingText.review_links_revoked_at({ when: at(link.revokedAt) });
  }
  if (link.status === 'expired') {
    return sharingText.review_links_ended({ when: at(link.expiresAt) });
  }
  return sharingText.review_links_until({ when: at(link.expiresAt) });
}

function RevokeButton({
  workspaceId,
  link,
}: {
  readonly workspaceId: string;
  readonly link: ReviewLink;
}) {
  const revoke = useRevokeReviewLink(workspaceId);
  const [asking, setAsking] = useState(false);
  const who = link.inviteeName ?? link.inviteeEmail;
  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setAsking(true)}>
        {sharingText.review_links_revoke()}
      </Button>
      {asking ? (
        <ConfirmDelete
          title={sharingText.review_links_revoke_title({ who })}
          body={sharingText.review_links_revoke_body()}
          keepLabel={sharingText.review_links_keep()}
          confirmLabel={sharingText.review_links_revoke()}
          pending={revoke.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() =>
            revoke.mutate(link.id, {
              onSuccess: () => toast(sharingText.review_links_revoked_toast({ who })),
              onSettled: () => setAsking(false),
            })
          }
        />
      ) : null}
    </>
  );
}

function inviteeText({ erased, inviteeName, inviteeEmail }: ReviewLink): string {
  if (erased) return sharingText.review_links_erased();
  return inviteeName === null ? inviteeEmail : `${inviteeName} · ${inviteeEmail}`;
}

interface LinkRowProps {
  readonly mayErase: boolean;
  readonly workspaceId: string;
  readonly link: ReviewLink;
  readonly formats: Formats;
}

export function LinkRow({ workspaceId, link, formats, mayErase }: LinkRowProps) {
  const at = (iso: string) => formats.stamp.format(new Date(iso));
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-0.5 text-sm">
        <span className="wrap-break-word font-medium">{inviteeText(link)}</span>
        <span className="text-muted-foreground">
          {[
            statusText(link.status),
            rightsText(link),
            sharingText.review_links_posts({ count: link.postIds.length }),
          ].join(' · ')}
        </span>
        <span className="text-muted-foreground">
          {endText(link, at)}
          {' · '}
          {link.lastUsedAt === null
            ? sharingText.review_links_never_opened()
            : sharingText.review_links_last_opened({ when: at(link.lastUsedAt) })}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {link.status === 'active' ? <RevokeButton workspaceId={workspaceId} link={link} /> : null}
        {mayErase && !link.erased ? (
          <EraseReviewer workspaceId={workspaceId} link={link} formats={formats} />
        ) : null}
      </div>
    </li>
  );
}
