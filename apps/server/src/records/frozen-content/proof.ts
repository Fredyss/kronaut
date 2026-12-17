import { CONTENT_HASH_V, contentHash } from '@kronaut/compose';
import type { ContentProof } from '../../policy/approval-policy/content-proof.ts';
import { contentHashInput, type ResolvedDestination, unsignedHashInput } from './snapshot.ts';

export interface Proven {
  readonly proof: ContentProof;
  readonly unsigned: ContentProof | null;
}

export async function proveContent(resolved: ResolvedDestination): Promise<ContentProof> {
  return { hash: Buffer.from(await contentHash(contentHashInput(resolved))), v: CONTENT_HASH_V };
}

export async function proveFrozen(resolved: ResolvedDestination): Promise<Proven> {
  const proof = await proveContent(resolved);
  if (resolved.destination.signature === undefined) return { proof, unsigned: null };
  const unsigned = Buffer.from(await contentHash(unsignedHashInput(resolved)));
  return { proof, unsigned: { hash: unsigned, v: CONTENT_HASH_V } };
}
