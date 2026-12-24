import {
  type BrandImage,
  BrandImageError,
  type BrandImageProblem,
  type BrandImageRequest,
  drawBrandImage,
  ImageWorkerLateError,
  ImageWorkersBusyError,
} from '@kronaut/media';
import { HttpError, type IssueDetail } from '../../../base/http/errors.ts';

export function refused(detail: IssueDetail): HttpError {
  return new HttpError('unprocessable', 'The image could not be made.', { details: [detail] });
}

function detailOf(problem: BrandImageProblem): IssueDetail {
  const code = problem.kind;
  switch (problem.kind) {
    case 'text_too_long':
      return { path: `body.texts.${problem.textId}`, code, limit: problem.fits };
    case 'character_missing':
      return { path: `body.texts.${problem.textId}`, code, character: problem.character };
    case 'text_missing':
    case 'text_unknown':
      return { path: `body.texts.${problem.textId}`, code };
    case 'layout_unknown':
      return { path: 'body.layout', code };
    case 'contrast_too_low':
      return { path: 'body.background', code };
    case 'photo_required':
    case 'photo_not_used':
    case 'photo_unreadable':
      return { path: 'body.photoId', code };
  }
}

export async function draw(request: BrandImageRequest): Promise<BrandImage> {
  try {
    return await drawBrandImage(request);
  } catch (error) {
    if (error instanceof BrandImageError) throw refused(detailOf(error.problem));
    if (error instanceof ImageWorkerLateError) {
      throw new HttpError('unavailable', 'The image took too long to draw.', {
        details: [{ path: 'body', code: 'took_too_long' }],
      });
    }
    if (error instanceof ImageWorkersBusyError) {
      throw new HttpError('unavailable', 'Too many images are being made; try again shortly.');
    }
    throw error;
  }
}
