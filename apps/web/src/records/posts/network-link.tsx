import type { ComponentProps } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { httpsUrl } from './destinations.ts';

interface NetworkLinkProps extends Pick<ComponentProps<'a'>, 'className' | 'role' | 'onClick'> {
  readonly provider: string;
  readonly url: string | null;
}

export function NetworkLink({ provider, url, ...rest }: NetworkLinkProps) {
  const link = httpsUrl(url);
  if (link === null) return null;
  return (
    <a href={link} target="_blank" rel="noopener noreferrer" {...rest}>
      {m.post_view_on({ network: providerUi(provider).name() })}
    </a>
  );
}
