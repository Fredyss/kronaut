// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { writeContract } from '../../base/api/testing.tsx';
import { m } from '../../base/locale/i18n.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { PolicyForm, useSavePolicy } from './policy-form.tsx';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const values = {
  mode: 'required',
  requiredApprovals: 2,
  allowSelfApproval: false,
  allowReviewerLinks: false,
  rescheduleToleranceMin: 0,
} as const;

writeContract(() => useSavePolicy({ workspaceId: 'ws_1', version: 1 }).mutateAsync, {
  kind: 'create',
  input: values,
});
writeContract(
  () => useSavePolicy({ workspaceId: 'ws_1', brandId: 'br_1', version: 1 }).mutateAsync,
  { kind: 'create', input: values },
);

function saveAnswered(code: string) {
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async () => Response.json({ error: { code, message: '' } }, { status: 409 }),
  });
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>
        <PolicyForm title="Policy" initial={values} editable workspaceId="ws_1" version={1} />
      </QueryClientProvider>
    </ApiClientContext.Provider>,
  );
  fireEvent.click(screen.getByRole('button', { name: m.settings_save() }));
}

it('says someone else changed the settings on a stale version', async () => {
  saveAnswered('version_conflict');
  await vi.waitFor(() => expect(toast).toHaveBeenCalledWith(settingsText.settings_conflict()));
  expect(screen.queryByRole('alert')).toBeNull();
});

it('words any other 409 inline, not as a settings conflict', async () => {
  saveAnswered('conflict');
  expect((await screen.findByRole('alert')).textContent).toBe(m.error_changed());
  expect(toast).not.toHaveBeenCalledWith(settingsText.settings_conflict());
});
