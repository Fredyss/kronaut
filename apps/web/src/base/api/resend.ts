import type { Client } from '@kronaut/sdk';

const NEW_COOKIE_MS = 500;
// Here a 401 can be the answer to a wrong password or code, and sending that again would count twice.
const PROOF_PATH = /^\/v1\/auth\/(?!(?:logout|passkey-proof\/options)$)/;

function mayResend(request: Request): boolean {
  if (request.method !== 'GET' && PROOF_PATH.test(new URL(request.url).pathname)) return false;
  const type = request.headers.get('Content-Type');
  return type === null || type.startsWith('application/json');
}

// `question`: who is signed in. `session`: starts or ends a session, whoever is signed in. `other`: goes out as that
// person.
export type RequestKind = 'question' | 'session' | 'other';

const SESSION_PATH = /^\/v1\/auth\/(?:login(?:\/.*)?|logout|password|setup-link\/open|sign-up)$/;

function kindOf({ method, url }: Request): RequestKind {
  const { pathname } = new URL(url);
  if (method === 'GET' && pathname === '/v1/me') return 'question';
  return SESSION_PATH.test(pathname) ? 'session' : 'other';
}

// `mayGo` can let a request wait or fail, `mayArrive` its answer.
export function holdRequests(
  client: Client,
  mayGo: (kind: RequestKind) => Promise<void> | undefined,
  mayArrive: () => Promise<void> | undefined,
): void {
  const send = client.getConfig().fetch;
  if (send === undefined) return;
  client.setConfig({
    fetch: async (input, init) => {
      await mayGo(kindOf(input instanceof Request ? input : new Request(input, init)));
      try {
        return await send(input, init);
      } finally {
        await mayArrive();
      }
    },
  });
}

// A password or factor change gives the session a new cookie, so a request that crosses it is refused although the
// browser is still signed in. The server changed nothing for a refused request, so it is sent once more. Uploads aren't:
// a second copy of a large body would stay in memory.
export function resendCrossedRequests(client: Client, signedInAs: () => string | undefined): void {
  const send = client.getConfig().fetch;
  if (send === undefined) return;
  client.setConfig({
    fetch: async (input, init) => {
      const person = signedInAs();
      if (!(input instanceof Request) || person === undefined || !mayResend(input)) {
        return send(input, init);
      }
      const copy = input.clone();
      const answer = await send(input, init);
      if (answer.status !== 401) return answer;
      await new Promise((resolve) => setTimeout(resolve, NEW_COOKIE_MS));
      return signedInAs() === person ? send(copy, init) : answer;
    },
  });
}
