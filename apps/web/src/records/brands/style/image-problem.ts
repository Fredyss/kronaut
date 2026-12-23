import { ApiRequestError } from '@kronaut/sdk';
import { errorCode, isAmbiguous } from '../../../base/api/errors.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';

export interface ImageProblem {
  readonly code: string;
  readonly textId: string | null;
  readonly limit: number | null;
  readonly character: string | null;
  readonly refusal: string | null;
}

const TEXT_PATH = 'body.texts.';

export function imageProblem(error: unknown): ImageProblem {
  const refusal = isAmbiguous(error) ? null : apiErrorMessage(errorCode(error));
  const detail = error instanceof ApiRequestError ? error.body.error.details?.[0] : undefined;
  if (detail === undefined) {
    return { code: errorCode(error), textId: null, limit: null, character: null, refusal };
  }
  const { code, path, limit = null, character = null } = detail;
  const textId = path.startsWith(TEXT_PATH) ? path.slice(TEXT_PATH.length) : null;
  return { code, textId, limit, character, refusal };
}
