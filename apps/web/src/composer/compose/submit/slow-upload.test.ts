import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ComposeWhen } from './compose-input.ts';
import { harness, input, POST_PATH } from './testing.ts';

const PRESSED = new Date('2999-03-01T08:29:50Z');
const TOO_LATE = new Date('2999-03-01T08:30:10Z');
const UPLOAD = 'POST /v1/workspaces/ws_1/media';

const at = (scheduleLocal: string): ComposeWhen => ({
  mode: 'instant',
  scheduleLocal,
  scheduleTz: 'Europe/Vienna',
});
const soon = at('2999-03-01T09:30');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: PRESSED });
});

afterEach(() => {
  vi.useRealTimers();
});

function slowUpload(state: string) {
  return harness(state, ({ line }) => {
    if (line !== UPLOAD) return undefined;
    vi.setSystemTime(TOO_LATE);
    return Response.json({ id: 'media_1', aiGenerated: false }, { status: 201 });
  });
}

function withNewImage(when: ComposeWhen) {
  const { content } = input('Hello');
  const file = new File(['image'], 'cat.png', { type: 'image/png' });
  const images = [{ id: 'local', file, altText: '', aiGenerated: false }];
  return input('Hello', { content: { ...content, images }, when });
}

it('leaves a scheduled post alone when its new time passed during the upload', async () => {
  const { submit, lines } = slowUpload('scheduled');
  const error = await submit(withNewImage(soon)).catch((caught: unknown) => caught);
  expect(error).toMatchObject({
    step: 'unschedule',
    cause: { name: 'PastTimeError' },
    unscheduled: false,
  });
  expect(lines()).toEqual([UPLOAD]);
});

it('saves with a later time after that, without a second upload', async () => {
  const { submit, lines } = slowUpload('scheduled');
  await submit(withNewImage(soon)).catch(() => undefined);
  await submit(withNewImage(at('2999-03-01T10:30')));
  expect(lines()).toEqual([
    UPLOAD,
    `POST ${POST_PATH}/unschedule`,
    `PATCH ${POST_PATH}`,
    `POST ${POST_PATH}/schedule`,
  ]);
});

it('leaves the time of a post without a schedule to the server', async () => {
  const { submit, lines } = slowUpload('draft');
  await submit(withNewImage(soon));
  expect(lines()).toEqual([UPLOAD, `PATCH ${POST_PATH}`, `POST ${POST_PATH}/schedule`]);
});
