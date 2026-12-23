import { reencodeImage } from '@kronaut/media';
import { type Answer, readAnswer } from './answer.ts';
import type { Context } from './context/gather.ts';
import {
  type Cost,
  type FailureReason,
  type Model,
  type ModelResult,
  TIME_LIMIT_MS,
} from './model/model.ts';
import { IMAGE_MAX_SIDE } from './model/prices.ts';
import type { Question } from './question.ts';

export type ReadImage = (workspaceId: string, mediaId: string) => Promise<Uint8Array>;

export interface CallDeps {
  readonly model: Model;
  readonly readImage: ReadImage;
  readonly timeLimitMs?: number | undefined;
}

export interface Called {
  readonly answer: Answer;
  readonly cost: Cost;
  readonly cause: string;
}

interface Call {
  readonly workspaceId: string;
  readonly kind: Question['kind'];
  readonly context: Context;
}

function failed(reason: FailureReason, cost: Cost, cause: string): Called {
  return { answer: { status: 'failed', reason }, cost, cause };
}

// One after another, so a request holds one original in memory and one place in the line that uploads share.
async function shrink(deps: CallDeps, call: Call, signal: AbortSignal): Promise<Uint8Array[]> {
  const images: Uint8Array[] = [];
  for (const mediaId of call.context.images) {
    signal.throwIfAborted();
    const original = await deps.readImage(call.workspaceId, mediaId);
    const small = await reencodeImage(original, 'webp', {
      maxSide: IMAGE_MAX_SIDE,
      firstFrameOnly: true,
      signal,
    });
    images.push(small.bytes);
  }
  signal.throwIfAborted();
  return images;
}

function answered(call: Call, result: ModelResult): Called {
  if (result.reason !== undefined) return failed(result.reason, result.cost, result.cause);
  const answer = readAnswer(call.kind, call.context, result.answer);
  if (answer === null) return failed('unusable', result.cost, 'failed_check');
  return { answer, cost: result.cost, cause: result.cause };
}

export async function callModel(deps: CallDeps, call: Call): Promise<Called> {
  const signal = AbortSignal.timeout(deps.timeLimitMs ?? TIME_LIMIT_MS);
  let images: Uint8Array[];
  try {
    images = await shrink(deps, call, signal);
  } catch {
    return signal.aborted
      ? failed('busy', 'nothing', 'image_wait')
      : failed('image', 'nothing', 'image');
  }
  try {
    return answered(call, await deps.model.ask(call.context.prompt, images, signal));
  } catch {
    return failed('busy', 'unknown', 'exception');
  }
}
