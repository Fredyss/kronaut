import { type ProviderError, ProviderFailure } from '@kronaut/core';
import { toProviderFailure } from './failure.ts';
import { TOKEN_INVALID } from './meta-graph.ts';

// Missing permissions, and a post or metric that doesn't exist.
const REFUSALS = new Set([3, 10, 100]);
// Facebook has no insights for this post: its Page is too small, or it isn't a public post of the Page itself.
const NO_INSIGHTS = new Set([
  2_874_008, 2_932_001, 2_932_003, 2_932_004, 2_932_005, 2_932_006, 2_932_007, 2_932_009,
]);
const NOT_RIGHT_NOW = 2_932_010;

function graphCodes(error: ProviderError): readonly number[] {
  return 'detail' in error ? (error.detail ?? '').split('/').map(Number) : [];
}

function readError(error: ProviderError): ProviderError {
  const codes = graphCodes(error);
  // Meta may name these as the subcode of a general error, even of one that passes.
  if (codes.some((code) => NO_INSIGHTS.has(code)))
    return { kind: 'permanent', code: 'no_insights', detail: codes.join('/') };
  if (error.kind !== 'permanent') return error;
  const [code = 0] = codes;
  // The person has to unlock the account or get the role back. That says nothing about a post, so the channel waits.
  if (code === TOKEN_INVALID) return { kind: 'auth_expired' };
  const refused = REFUSALS.has(code) || (code >= 200 && code <= 299);
  if (refused && !codes.includes(NOT_RIGHT_NOW)) return error;
  return { kind: 'transient', detail: error.detail ?? error.code };
}

// A final failure ends a post's reads or empties its insights, so on a read only a known refusal is one. Anything else is tried again, up to the cap per step.
export async function metaRead<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    throw new ProviderFailure(readError(toProviderFailure(error, 'none').error), { cause: error });
  }
}
