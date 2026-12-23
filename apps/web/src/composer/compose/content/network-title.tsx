import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { providerUi } from '../../../base/providers/ui.ts';

export function NetworkTitle({ provider }: { readonly provider: string }) {
  return (
    <p aria-hidden="true" className="flex items-center gap-2 font-medium text-sm">
      <ProviderIcon provider={provider} />
      {providerUi(provider).name()}
    </p>
  );
}
