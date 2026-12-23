const URI_MAX = 2048;
const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['127.0.0.1', '[::1]', 'localhost']);

function canonical(uri: string): URL | null {
  if (uri.length > URI_MAX) return null;
  const url = URL.parse(uri);
  if (url === null || url.username !== '' || url.password !== '' || url.hash !== '') return null;
  return `${url.protocol}//${url.host}${url.pathname}${url.search}` === uri ? url : null;
}

function isLoopback(url: URL): boolean {
  return url.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname);
}

export function isLoopbackRedirect(uri: string): boolean {
  const url = canonical(uri);
  return url !== null && isLoopback(url);
}

export function isLoopbackHost(host: string): boolean {
  const url = URL.parse(`http://${host}`);
  return url !== null && isLoopback(url);
}

export function validRedirectUri(uri: string): boolean {
  const url = canonical(uri);
  return url !== null && (url.protocol === 'https:' || isLoopback(url));
}

// RFC 8252: a native app gets a free port at run time, so a registered loopback URI matches on any port.
export function redirectMatches(registered: readonly string[], requested: string): boolean {
  if (registered.includes(requested)) return true;
  const asked = canonical(requested);
  if (asked === null || !isLoopback(asked)) return false;
  return registered.some((uri) => {
    const known = canonical(uri);
    return (
      known !== null &&
      isLoopback(known) &&
      known.hostname === asked.hostname &&
      known.pathname === asked.pathname &&
      known.search === asked.search
    );
  });
}
