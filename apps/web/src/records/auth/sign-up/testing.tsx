import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { fireEvent, render, screen } from '@testing-library/react';
import { App, createApp } from '../../../app.tsx';

export const EMAIL = 'ada@example.test';
export const PASSWORD = 'correct horse battery';
export const NAME_PROBLEM = 'Use a name with 1 to 120 characters.';
export const me = {
  user: { id: 'usr_1', email: EMAIL, displayName: 'ada', locale: 'en', timezone: null },
  secondFactor: {
    ...{ state: 'none', totp: 'none', recoveryCodesLeft: 0, needed: true },
    ...{ setupUntil: '2099-01-01T00:00:00Z', passkeys: { counting: 0, stale: 0 } },
  },
  ...{ accessReviewDue: false, instanceAdmin: false, instanceAdminsConfigured: false },
  ...{ sourceUrl: 'https://example.test', workspaces: [], closedWorkspaces: [] },
};

type State = 'new' | 'no_password' | 'ready' | 'closed';

export interface Server {
  readonly state?: State;
  readonly answer?: () => Response;
  readonly after?: State | readonly State[];
  readonly offer?: Promise<void>;
  readonly signedIn?: Promise<void>;
  readonly saved?: Promise<void> | readonly Promise<void>[];
  readonly emailAfter?: string;
}

function offered(state: State, email: string): Response {
  return Response.json(state === 'closed' ? { state } : { state, email });
}

export type Opened = ReturnType<typeof open>;

export function refusal(code: string, status: number, details?: readonly object[]): () => Response {
  return () => Response.json({ error: { code, message: '', details } }, { status });
}

export function open(path: string, server: Server = {}) {
  const { state = 'new', answer, after = [], offer, signedIn, saved } = server;
  const { emailAfter = EMAIL } = server;
  const sent: unknown[] = [];
  let now = state;
  const states = [after].flat();
  const waits = [saved].flat();
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      if (new URL(request.url).pathname !== '/v1/auth/sign-up') {
        if (sent.length > 0 && answer === undefined) {
          await signedIn;
          return Response.json(me);
        }
        return refusal('unauthenticated', 401)();
      }
      if (request.method === 'GET') {
        await offer;
        return offered(now, sent.length === 0 ? EMAIL : emailAfter);
      }
      sent.push(await request.json());
      await waits[sent.length - 1];
      now = states.shift() ?? now;
      return answer?.() ?? new Response(null, { status: 204 });
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { sent, router };
}

export async function nameWorkspace(name = 'Ada Studio'): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Name your workspace'), {
    target: { value: name },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
}

export async function choosePassword(
  password = PASSWORD,
  repeated = password,
  button = 'Create my account',
): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Password'), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Repeat the password'), { target: { value: repeated } });
  fireEvent.click(screen.getByRole('button', { name: button }));
}
