import { ImageWorkersBusyError } from '../worker-run.ts';
import { PhotoError, PhotoLateError } from './draw.ts';
import { LayoutError } from './page.ts';
import type { BrandImageProblem, BrandImageReply, DrawnImage } from './protocol.ts';

export class BrandImageError extends Error {
  readonly problem: BrandImageProblem;

  constructor(problem: BrandImageProblem) {
    super(problem.kind);
    this.name = 'BrandImageError';
    this.problem = problem;
  }
}

export function replyTo(error: unknown): BrandImageReply {
  if (error instanceof LayoutError) return { ok: false, problem: error.problem };
  if (error instanceof PhotoError) return { ok: false, problem: { kind: 'photo_unreadable' } };
  if (error instanceof PhotoLateError) return { ok: false, problem: 'late' };
  throw error;
}

export function drawnIn(reply: BrandImageReply): DrawnImage {
  if (reply.ok) return reply;
  if (reply.problem === 'late') throw new ImageWorkersBusyError('the photo took too long');
  throw new BrandImageError(reply.problem);
}
