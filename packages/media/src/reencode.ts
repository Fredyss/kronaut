import {
  MEDIA_IMAGE_MAX_BYTES,
  type ReencodedImage,
  type ReencodeErrorKind,
  type ReencodeFormat,
  type ReencodeJob,
  type ReencodeReply,
} from './reencode-protocol.ts';
import { runImageWorker } from './worker-run.ts';

export class ReencodeError extends Error {
  readonly kind: ReencodeErrorKind;

  constructor(kind: ReencodeErrorKind, message: string) {
    super(message);
    this.name = 'ReencodeError';
    this.kind = kind;
  }
}

const WORKER_URL = new URL('./reencode-worker.ts', import.meta.url);

export async function reencodeImage(
  bytes: Uint8Array,
  format: ReencodeFormat,
  maxBytes = MEDIA_IMAGE_MAX_BYTES,
): Promise<ReencodedImage> {
  const input = new Uint8Array(bytes);
  const job: ReencodeJob = { bytes: input, format, maxBytes };
  const reply = await runImageWorker<ReencodeReply>({
    url: WORKER_URL,
    name: 'image re-encode',
    lane: 'upload',
    data: job,
    transfer: [input.buffer],
  });
  if (!reply.ok) throw new ReencodeError(reply.kind, reply.message);
  return { bytes: reply.bytes, width: reply.width, height: reply.height };
}
