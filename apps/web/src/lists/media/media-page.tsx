import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { m as mediaText } from '../../i18n/media.ts';
import { DRAFT_ROLES } from '../../records/posts/permissions.ts';
import { MediaLibrary } from './library.tsx';

export function MediaPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <section
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6 outline-none"
    >
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-2xl tracking-tight">{mediaText.media_title()}</h1>
        <p className="text-muted-foreground text-sm">{mediaText.media_subtitle()}</p>
      </header>
      {workspace === undefined ? null : (
        <MediaLibrary workspaceId={workspace.id} canMake={DRAFT_ROLES.has(workspace.role)} />
      )}
    </section>
  );
}
