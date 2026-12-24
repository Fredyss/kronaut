import type {
  ReencodedImage,
  ReencodeErrorKind,
  ReencodeFormat,
  ReencodeJob,
  ReencodeReply,
  ReencodeShape,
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

export interface ReencodeOptions extends ReencodeShape {
  readonly signal?: AbortSignal | undefined;
}

export async function reencodeImage(
  bytes: Uint8Array,
  format: ReencodeFormat,
  { signal, ...shape }: ReencodeOptions = {},
): Promise<ReencodedImage> {
  const input = new Uint8Array(bytes);
  const job: ReencodeJob = { ...shape, bytes: input, format };
  const reply = await runImageWorker<ReencodeReply>({
    url: WORKER_URL,
    name: 'image re-encode',
    lane: 'upload',
    data: job,
    transfer: [input.buffer],
    signal,
  });
  if (!reply.ok) throw new ReencodeError(reply.kind, reply.message);
  return { bytes: reply.bytes, width: reply.width, height: reply.height };
}
