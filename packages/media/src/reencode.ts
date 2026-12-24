import type {
  ReencodedImage,
  ReencodeErrorKind,
  ReencodeFormat,
  ReencodeJob,
  ReencodeReply,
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
): Promise<ReencodedImage> {
  const input = new Uint8Array(bytes);
  const job: ReencodeJob = { bytes: input, format };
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
