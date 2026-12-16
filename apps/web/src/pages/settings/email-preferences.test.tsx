// @vitest-environment happy-dom
import { useQueryClient } from '@tanstack/react-query';
import { writeContract } from '../../base/api/testing.tsx';
import { emailPreferencesKey, useSaveEmailPreferences } from './email-preferences.ts';

writeContract(
  () => {
    const queryClient = useQueryClient();
    if (queryClient.getQueryData(emailPreferencesKey('ws_1')) === undefined) {
      queryClient.setQueryData(emailPreferencesKey('ws_1'), {
        approvals: true,
        channels: true,
        failures: true,
      });
    }
    return useSaveEmailPreferences('ws_1').mutateAsync;
  },
  {
    kind: 'replace',
    input: { key: 'failures', on: false },
    success: () => Response.json({ email: { approvals: true, channels: true, failures: false } }),
  },
);
