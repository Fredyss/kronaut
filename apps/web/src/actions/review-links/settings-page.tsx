import { Button, SettingsCard, SettingsPage } from '@kronaut/ui';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { browserTimeZone } from '../../base/locale/browser.ts';
import { useLocale } from '../../base/locale/context.ts';
import { useFormats } from '../../base/locale/formats.ts';
import { LoadState } from '../../base/ui/load-state.tsx';
import { m as settingsText } from '../../i18n/settings.ts';
import { canShareForReview } from '../../records/posts/permissions.ts';
import { LinkRow } from './link-row.tsx';
import { reviewLinksQuery } from './queries.ts';

interface LinkListProps {
  readonly workspaceId: string;
  readonly mayErase: boolean;
}

function LinkList({ workspaceId, mayErase }: LinkListProps) {
  const client = useApiClient();
  const { locale } = useLocale();
  const [timeZone] = useState(browserTimeZone);
  const formats = useFormats(locale, timeZone);
  const links = useInfiniteQuery(reviewLinksQuery(client, workspaceId));
  if (links.data === undefined) return <LoadState failed={links.isError} />;
  const items = links.data.pages.flatMap((page) => page.items);
  if (items.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">{settingsText.settings_review_links_empty()}</p>
    );
  }
  return (
    <SettingsCard title={settingsText.settings_review_links_title()}>
      <ul className="flex flex-col divide-y">
        {items.map((link) => (
          <LinkRow
            key={link.id}
            workspaceId={workspaceId}
            link={link}
            formats={formats}
            mayErase={mayErase}
          />
        ))}
      </ul>
      {links.hasNextPage ? (
        <div className="flex justify-center border-t py-3">
          <Button
            type="button"
            variant="outline"
            disabled={links.isFetchingNextPage}
            onClick={() => void links.fetchNextPage()}
          >
            {settingsText.settings_review_links_more()}
          </Button>
        </div>
      ) : null}
    </SettingsCard>
  );
}

export function ReviewLinkSettingsPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <SettingsPage
      title={settingsText.settings_review_links_title()}
      intro={settingsText.settings_review_links_intro()}
    >
      {workspace === undefined ? null : canShareForReview(workspace.role) ? (
        <LinkList workspaceId={workspace.id} mayErase={isManager(workspace.role)} />
      ) : (
        <p className="text-muted-foreground text-sm">
          {settingsText.settings_review_links_not_allowed()}
        </p>
      )}
    </SettingsPage>
  );
}
