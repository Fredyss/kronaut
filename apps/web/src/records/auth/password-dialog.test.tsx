// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { PasswordDialog } from './password-dialog.tsx';
import type { Proof } from './second-factor.ts';

afterEach(cleanup);

function mount(totp: 'on' | 'off' | 'none', failed = false): Proof[] {
  const proofs: Proof[] = [];
  const queryClient = new QueryClient();
  queryClient.setQueryData(ME_KEY, { secondFactor: { totp } });
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientContext value={createApiClient({ baseUrl: 'http://kronaut.test' })}>
        <PasswordDialog
          pending={false}
          failed={failed}
          onConfirm={(proof) => proofs.push(proof)}
          onClose={() => undefined}
        />
      </ApiClientContext>
    </QueryClientProvider>,
  );
  return proofs;
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const confirm = () => screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement;

describe('confirming a password in the app (AUTH-06)', () => {
  it('asks only for the password without an authenticator app', () => {
    const proofs = mount('none');
    expect(screen.queryByLabelText('Authenticator code')).toBeNull();
    type('Password', 'correct horse');
    fireEvent.click(confirm());
    expect(proofs).toEqual([{ password: 'correct horse' }]);
  });

  it('asks for the code too with one', () => {
    const proofs = mount('on', true);
    type('Password', 'correct horse');
    expect(confirm().disabled).toBe(true);
    type('Authenticator code', '123456');
    fireEvent.click(confirm());
    expect(proofs).toEqual([{ password: 'correct horse', code: '123456' }]);
    expect(screen.getByRole('alert').textContent).toMatch(/Check the password and the code/);
  });

  it('explains how to switch the app back on', () => {
    mount('off');
    expect(screen.getByText(/Sign out, then sign in with a recovery code/)).toBeDefined();
  });
});
