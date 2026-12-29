import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useApiClient } from '../../../base/api/client.ts';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { providerUi } from '../../../base/providers/ui.ts';
import { providerAppsQuery } from './queries.ts';

const ITEM =
  'flex items-center gap-2 rounded-md px-3 py-1.5 text-muted-foreground text-sm hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground';

export function NetworkMenu({ workspaceId }: { readonly workspaceId: string }) {
  const client = useApiClient();
  const apps = useQuery(providerAppsQuery(client, workspaceId)).data;
  if (apps === undefined || apps.providers.length === 0) return null;
  return (
    <ul className="mt-1 ml-3 hidden flex-col gap-0.5 border-l pl-2 md:flex">
      {apps.providers.map(({ provider }) => (
        <li key={provider}>
          <Link to="/settings/networks/$provider" params={{ provider }} className={ITEM}>
            <ProviderIcon provider={provider} />
            {providerUi(provider).name()}
          </Link>
        </li>
      ))}
    </ul>
  );
}
