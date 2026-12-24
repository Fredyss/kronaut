// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';

afterEach(cleanup);

describe('choosing a password from a link', () => {
  it.each([
    ['unchanged', 'That is your current password. Choose a different one.'],
    ['too_short', 'Use at least 12 characters.'],
  ])('says why the server refused it: %s', async (code, text) => {
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async () =>
        Response.json(
          { error: { code: 'unprocessable', message: '', details: [{ path: 'password', code }] } },
          { status: 422 },
        ),
    });
    const history = createMemoryHistory({ initialEntries: ['/reset-password#token=kro_rst_x'] });
    const { router, queryClient } = createApp(client, history);
    render(<App router={router} queryClient={queryClient} client={client} />);
    const [password, again] = await screen.findAllByLabelText(/password/i);
    for (const input of [password, again]) {
      if (input !== undefined) fireEvent.change(input, { target: { value: 'the same password' } });
    }
    const form = password?.closest('form');
    if (form) fireEvent.submit(form);
    expect((await screen.findByRole('alert')).textContent).toBe(text);
  });

  it.each([
    [true, '/second-factor'],
    [false, '/login'],
  ])('goes on to the right page when setup is %s', async (setup, path) => {
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async (input) => {
        if ((input as Request).method === 'POST') return Response.json({ setup });
        return Response.json({
          user: { id: 'usr_1', displayName: null, email: 'ada@example.test', locale: 'en' },
          secondFactor: { totp: 'none', recoveryCodesLeft: 0, needed: true, setupUntil: null },
          workspaces: [],
        });
      },
    });
    const history = createMemoryHistory({ initialEntries: ['/reset-password#token=kro_rst_x'] });
    const { router, queryClient } = createApp(client, history);
    render(<App router={router} queryClient={queryClient} client={client} />);
    for (const input of await screen.findAllByLabelText(/password/i)) {
      fireEvent.change(input, { target: { value: 'a brand new passphrase' } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Set password' }));
    await waitFor(() => expect(history.location.pathname).toBe(path));
  });
});
