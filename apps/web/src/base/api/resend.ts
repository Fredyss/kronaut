import type { Client } from '@kronaut/sdk';

const NEW_COOKIE_MS = 500;
// Here a 401 can be the answer to a wrong password or code, and sending that again would count twice.
const PROOF_PATH = /^\/v1\/auth\/(?!(?:logout|passkey-proof\/options)$)/;

function mayResend(request: Request): boolean {
  if (request.method !== 'GET' && PROOF_PATH.test(new URL(request.url).pathname)) return false;
  const type = request.headers.get('Content-Type');
  return type === null || type.startsWith('application/json');
}

// `mayGo` is told whether the request asks who is signed in, and can let it wait or fail.
export function holdRequests(
  client: Client,
  mayGo: (asksWho: boolean) => Promise<void> | undefined,
): void {
  const send = client.getConfig().fetch;
  if (send === undefined) return;
  client.setConfig({
    fetch: async (input, init) => {
      const { method, url } = input instanceof Request ? input : new Request(input, init);
      await mayGo(method === 'GET' && new URL(url).pathname === '/v1/me');
      return send(input, init);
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
