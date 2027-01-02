import type { ComposeWhen } from '../compose-input.ts';
import { formFingerprint } from '../draft-body.ts';
import { createSubmitter } from '../submit.ts';
import { asPost, input, opened } from '../testing.ts';
import { fakeServer } from './server.ts';

export const at = (scheduleLocal: string) => ({
  mode: 'instant' as const,
  scheduleLocal,
  scheduleTz: 'Europe/Vienna',
});

export const DRAFT: ComposeWhen = { mode: 'draft' };
export const ASAP: ComposeWhen = { mode: 'asap' };
export const MONDAY = at('2999-03-04T09:30');
export const TUESDAY = at('2999-03-05T09:30');
export const WEDNESDAY = at('2999-03-06T09:30');

export function onPost({ mode: scheduleMode, ...time }: typeof MONDAY) {
  return { scheduleMode, ...time };
}

// `save` gives back the refusal instead of throwing it.
export function openedDraft(fields: object = {}) {
  const server = fakeServer();
  Object.assign(server.post, { text: 'Hello', ...fields });
  const start = {
    post: asPost(structuredClone(server.post)),
    fingerprint: formFingerprint(input('Hello')),
  };
  const submit = createSubmitter(server.client, 'ws_1', start);
  const save = (text: string, when: ComposeWhen, request: { note: string } | null = null) =>
    submit(input(text, { when, request })).catch((caught: unknown) => caught);
  return { ...server, submit, save };
}

export const SCHEDULED = {
  ...onPost(MONDAY),
  publishSummary: 'scheduled',
  destinations: opened('scheduled').destinations,
};

export const openedScheduled = () => openedDraft(SCHEDULED);
