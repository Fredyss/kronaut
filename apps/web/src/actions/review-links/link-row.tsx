import { Button, ConfirmDelete, toast } from '@kronaut/ui';
import { useState } from 'react';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import type { Formats } from '../../base/locale/formats.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import type { ReviewLink } from './queries.ts';
import { useRevokeReviewLink } from './writes.ts';

function statusText(status: ReviewLink['status']): string {
  switch (status) {
    case 'active':
      return settingsText.settings_review_links_active();
    case 'expired':
      return settingsText.settings_review_links_expired();
    case 'revoked':
      return settingsText.settings_review_links_revoked();
  }
}

function rightsText(link: ReviewLink): string {
  if (link.canDecide && link.canComment) return settingsText.settings_review_links_can_decide();
  if (link.canDecide) return settingsText.settings_review_links_can_decide_only();
  if (link.canComment) return settingsText.settings_review_links_can_comment();
  return settingsText.settings_review_links_read_only();
}

function endText(link: ReviewLink, at: (iso: string) => string): string {
  if (link.status === 'revoked' && link.revokedAt !== null) {
    return settingsText.settings_review_links_revoked_at({ when: at(link.revokedAt) });
  }
  if (link.status === 'expired') {
    return settingsText.settings_review_links_ended({ when: at(link.expiresAt) });
  }
  return settingsText.settings_review_links_until({ when: at(link.expiresAt) });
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
        {settingsText.settings_review_links_revoke()}
      </Button>
      {asking ? (
        <ConfirmDelete
          title={settingsText.settings_review_links_revoke_title({ who })}
          body={settingsText.settings_review_links_revoke_body()}
          keepLabel={settingsText.settings_review_links_keep()}
          confirmLabel={settingsText.settings_review_links_revoke()}
          pending={revoke.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() =>
            revoke.mutate(link.id, {
              onSuccess: () => toast(settingsText.settings_review_links_revoked_toast({ who })),
              onError: (error) => {
                if (errorStatus(error) !== 401) {
                  toast(apiErrorMessage(errorCode(error)), 'destructive');
                }
              },
              onSettled: () => setAsking(false),
            })
          }
        />
      ) : null}
    </>
  );
}

interface LinkRowProps {
  readonly workspaceId: string;
  readonly link: ReviewLink;
  readonly formats: Formats;
}

export function LinkRow({ workspaceId, link, formats }: LinkRowProps) {
  const at = (iso: string) => formats.stamp.format(new Date(iso));
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-0.5 text-sm">
        <span className="font-medium">
          {link.inviteeName === null
            ? link.inviteeEmail
            : `${link.inviteeName} · ${link.inviteeEmail}`}
        </span>
        <span className="text-muted-foreground">
          {[
            statusText(link.status),
            rightsText(link),
            settingsText.settings_review_links_posts({ count: link.postIds.length }),
          ].join(' · ')}
        </span>
        <span className="text-muted-foreground">
          {endText(link, at)}
          {' · '}
          {link.lastUsedAt === null
            ? settingsText.settings_review_links_never_opened()
            : settingsText.settings_review_links_last_opened({ when: at(link.lastUsedAt) })}
        </span>
      </div>
      {link.status === 'active' ? <RevokeButton workspaceId={workspaceId} link={link} /> : null}
    </li>
  );
}
