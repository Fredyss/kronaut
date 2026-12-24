import { ImageWorkersBusyError, runImageWorker } from '../worker-run.ts';
import { layoutById } from './layouts/index.ts';
import { LayoutError } from './page.ts';
import { readableBackgrounds } from './palette.ts';
import type {
  BrandImage,
  BrandImageJob,
  BrandImageProblem,
  BrandImageReply,
  BrandImageRequest,
  DrawnImage,
  LogoErrorKind,
  LogoReply,
} from './protocol.ts';
import { plainTexts } from './texts.ts';

const DRAW_TIMEOUT_MS = 20_000;
const MAX_WAITING = 20;

export class BrandImageError extends Error {
  readonly problem: BrandImageProblem;

  constructor(problem: BrandImageProblem) {
    super(problem.kind);
    this.name = 'BrandImageError';
    this.problem = problem;
  }
}

export class LogoError extends Error {
  readonly kind: LogoErrorKind;

  constructor(kind: LogoErrorKind) {
    super(kind);
    this.name = 'LogoError';
    this.kind = kind;
  }
}

function jobFor(request: BrandImageRequest): BrandImageJob & { readonly layoutVersion: number } {
  const layout = layoutById(request.layout);
  if (layout === undefined) throw new BrandImageError({ kind: 'layout_unknown' });
  if (layout.photo === 'none' && request.photo !== null) {
    throw new BrandImageError({ kind: 'photo_not_used' });
  }
  if (layout.photo === 'required' && request.photo === null && request.sketch !== true) {
    throw new BrandImageError({ kind: 'photo_required' });
  }
  const background = request.background ?? readableBackgrounds(request.look.colours)[0] ?? 'main';
  try {
    const texts = plainTexts(layout, request.texts);
    return { ...request, texts, background, layoutVersion: layout.version };
  } catch (error) {
    if (error instanceof LayoutError) throw new BrandImageError(error.problem);
    throw error;
  }
}

export async function drawBrandImage(request: BrandImageRequest): Promise<BrandImage> {
  const { layoutVersion, ...job } = jobFor(request);
  const reply = await runImageWorker<BrandImageReply>({
    url: new URL('./worker.ts', import.meta.url),
    name: 'brand image',
    lane: 'brand',
    data: job,
    timeoutMs: DRAW_TIMEOUT_MS,
    maxWaiting: MAX_WAITING,
  });
  if (!reply.ok) {
    if (reply.problem === 'late') throw new ImageWorkersBusyError('the photo took too long');
    throw new BrandImageError(reply.problem);
  }
  const { bytes, width, height } = reply;
  return { bytes, width, height, texts: job.texts, background: job.background, layoutVersion };
}

export async function prepareLogo(bytes: Uint8Array): Promise<DrawnImage> {
  const input = new Uint8Array(bytes);
  const reply = await runImageWorker<LogoReply>({
    url: new URL('./logo-worker.ts', import.meta.url),
    name: 'logo',
    lane: 'brand',
    data: input,
    transfer: [input.buffer],
    timeoutMs: DRAW_TIMEOUT_MS,
    maxWaiting: MAX_WAITING,
  });
  if (!reply.ok) throw new LogoError(reply.kind);
  return { bytes: reply.bytes, width: reply.width, height: reply.height };
}
