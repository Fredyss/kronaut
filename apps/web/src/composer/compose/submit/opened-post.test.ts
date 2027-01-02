import { describe, expect, it } from 'vitest';
import type { ComposeWhen } from './compose-input.ts';
import { formFingerprint } from './draft-body.ts';
import { createSubmitter } from './submit.ts';
import { EarlierTryError, SubmitError } from './submit-error.ts';
import { type FakeServer, fakeServer, type Lost } from './testing/server.ts';
import { asPost, input, opened } from './testing.ts';

const DRAFT: ComposeWhen = { mode: 'draft' };
const at = (scheduleLocal: string) => ({
  mode: 'instant' as const,
  scheduleLocal,
  scheduleTz: 'Europe/Vienna',
});
const MONDAY = at('2999-03-04T09:30');
const TUESDAY = at('2999-03-05T09:30');
const ASAP: ComposeWhen = { mode: 'asap' };

describe('an opened post whose schedule got no answer', () => {
  async function openedAfterLost(fate: Lost, when: ComposeWhen, fields: object = {}) {
    const server = fakeServer();
    Object.assign(server.post, { text: 'Hello', ...fields });
    const fingerprint = formFingerprint(input('Hello'));
    const start = { post: asPost(structuredClone(server.post)), fingerprint };
    const submit = createSubmitter(server.client, 'ws_1', start);
    server.lose.schedule = fate;
    await submit(input('Hello', { when })).catch(() => undefined);
    server.steps.length = 0;
    return { ...server, submit };
  }

  it('stops for Keep as draft once it went out', async () => {
    const { submit, post } = await openedAfterLost('committed', ASAP);
    post.publishSummary = 'completed_all';
    const error = await submit(input('Hello', { when: DRAFT })).catch((e: unknown) => e);
    expect(error).toMatchObject({ cause: expect.any(EarlierTryError) });
  });

  it('is taken out of the schedule again when it belongs to a series', async () => {
    const { submit, steps } = await openedAfterLost('committed', MONDAY, { seriesId: 'series_1' });
    await submit(input('Hello', { when: DRAFT }));
    expect(steps).toEqual(['read', 'unschedule']);
  });

  it('does not pass for a draft when someone else edited and scheduled it', async () => {
    const { submit, post } = await openedAfterLost('never arrived', MONDAY);
    Object.assign(post, { version: post.version + 2, publishSummary: 'scheduled' });
    const error = await submit(input('Hello', { when: DRAFT })).catch((e: unknown) => e);
    expect(error).toMatchObject({ cause: { code: 'version_conflict' } });
  });

  it('keeps its canceled channel, and is no draft to a schedule that arrives later', async () => {
    const canceled = { id: 'dest_b', accountId: 'acct_b', variant: null, state: 'canceled' };
    const [own] = opened('draft').destinations;
    const fields = { destinations: [own, canceled] };
    const { submit, steps, post, arrive } = await openedAfterLost('late', MONDAY, fields);
    await submit(input('Hello', { when: DRAFT }));
    expect(steps).toEqual(['read', 'edit']);
    arrive();
    expect(post).toMatchObject({ publishSummary: 'draft', destinations: [own, canceled] });
  });

  it('sends the same empty edit again when that got no answer either', async () => {
    const { submit, steps, post, lose } = await openedAfterLost('never arrived', MONDAY);
    lose.edit = 'committed';
    const error = await submit(input('Hello', { when: DRAFT })).catch((e: unknown) => e);
    expect(error).toMatchObject({ step: 'update' });
    await submit(input('Hello', { when: DRAFT }));
    expect(steps).toEqual(['read', 'edit', 'edit']);
    expect(post).toMatchObject({ text: 'Hello', version: 2 });
  });

  it('is not written again when its schedule was refused and nothing changed', async () => {
    const { save, steps, refuse } = openedScheduled();
    refuse.schedule = 422;
    await save('Hello', ASAP);
    steps.length = 0;
    await save('Hello', DRAFT);
    expect(steps).toEqual(['read']);
  });

  it('comes back as someone else left it when nothing is to be written', async () => {
    const { submit, steps, post } = await openedAfterLost('never arrived', MONDAY);
    Object.assign(post, { version: post.version + 1, text: 'by someone else', tags: ['tag_2'] });
    const saved = await submit(input('Hello', { when: DRAFT }));
    expect(saved).toMatchObject({ text: 'by someone else', version: 2, tags: ['tag_2'] });
    const tagged = await submit(input('Hello', { when: DRAFT, tags: ['tag_1'] }));
    expect(tagged).toMatchObject({ text: 'by someone else', version: 2, tags: [] });
    expect(steps).toEqual(['read', 'read', 'tags']);
  });

  it.each([
    ['Edited', DRAFT, 'update'],
    ['Hello', MONDAY, 'schedule'],
  ])('never writes over an edit by someone else: %s', async (text, when, step) => {
    const { submit, post } = await openedAfterLost('never arrived', MONDAY);
    Object.assign(post, { version: post.version + 1, text: 'by someone else' });
    await submit(input('Hello', { when: DRAFT }));
    const error = await submit(input(text, { when })).catch((e: unknown) => e);
    expect(error).toMatchObject({ step, outdated: false, cause: { code: 'version_conflict' } });
    expect(post.text).toBe('by someone else');
  });
});

function openedScheduled() {
  const server = fakeServer();
  const { destinations } = opened('scheduled');
  Object.assign(server.post, { ...MONDAY, destinations, text: 'Hello' });
  Object.assign(server.post, { scheduleMode: 'instant', publishSummary: 'scheduled' });
  const start = {
    post: asPost(structuredClone(server.post)),
    fingerprint: formFingerprint(input('Hello')),
  };
  const submit = createSubmitter(server.client, 'ws_1', start);
  const save = (text: string, when: ComposeWhen) =>
    submit(input(text, { when })).catch((caught: unknown) => caught);
  return { ...server, save };
}

describe('an opened scheduled post', () => {
  it.each([
    ['Keep as draft', DRAFT],
    ['the time it had', MONDAY],
  ])('stops for %s when it went out after its move was refused', async (_, when) => {
    const { save, post, refuse } = openedScheduled();
    refuse.reschedule = 422;
    await save('Hello', TUESDAY);
    post.publishSummary = 'completed_all';
    expect(await save('Hello', when)).toMatchObject({
      cause: { name: 'EarlierTryError', postId: 'post_1' },
    });
  });

  // An edit is one version. Taking the post out of the schedule is another, but not when its standing approval ends.
  const EDITS = [
    ['Hello', MONDAY],
    ['Edited', MONDAY],
    ['Edited', DRAFT],
  ] as const;
  it.each(
    EDITS.flatMap(([text, when]) =>
      [1, 2].flatMap((versions) =>
        [{ refuse: 422 }, { lose: 'never arrived' as const }].map(
          (first) => [text, when, versions, first] as const,
        ),
      ),
    ),
  )(
    'never writes over an edit: %s, %o, %i versions later, %o',
    async (text, when, versions, first) => {
      const { save, post, refuse, lose } = openedScheduled();
      if ('refuse' in first) refuse.reschedule = first.refuse;
      else lose.reschedule = first.lose;
      await save('Hello', TUESDAY);
      const destinations = post.destinations.map((d) => ({ ...d, state: 'draft' }));
      const version = post.version + versions;
      const theirs = { text: 'by someone else', publishSummary: 'draft', version };
      Object.assign(post, { ...theirs, destinations });
      for (const _ of [1, 2]) {
        expect(await save(text, when)).toMatchObject({ cause: { code: 'version_conflict' } });
      }
      expect(post).toMatchObject(theirs);
      expect(await save('Hello', DRAFT)).toMatchObject(theirs);
    },
  );

  it('keeps the time that someone else gave it', async () => {
    const { save, post, refuse } = openedScheduled();
    refuse.reschedule = 422;
    await save('Hello', TUESDAY);
    const theirs = { scheduleLocal: '2999-03-06T09:30', version: post.version + 2 };
    Object.assign(post, theirs);
    expect(await save('Hello', MONDAY)).toMatchObject({ cause: { code: 'version_conflict' } });
    expect(post).toMatchObject(theirs);
  });

  it.each([
    ['Keep as draft', DRAFT, 'moved'],
    ['the time it had', MONDAY, 'moved'],
    ['Keep as draft', DRAFT, 'went out'],
    ['the time it had', MONDAY, 'went out'],
  ])('is not called saved once it is known to have changed: %s, %o, %s', async (_, when, fate) => {
    const { save, post } = openedScheduled();
    const wednesday = { scheduleLocal: '2999-03-06T09:30', version: post.version + 2 };
    Object.assign(post, fate === 'moved' ? wednesday : { publishSummary: 'completed_all' });
    for (const choice of [ASAP, when, when]) {
      expect(await save('Hello', choice)).toBeInstanceOf(SubmitError);
    }
  });

  it('does not call it a draft to go on from when the server wants it read anew', async () => {
    const { save, lose } = openedScheduled();
    lose.edit = 'committed';
    expect(await save('Edited', TUESDAY)).toMatchObject({ nowDraft: true });
    expect(await save('Edited again', TUESDAY)).toMatchObject({
      nowDraft: false,
      offSchedule: true,
      cause: { code: 'version_conflict' },
    });
  });

  it('does not call it one after a later refusal either, until a write went through', async () => {
    const { save, refuse } = openedScheduled();
    for (const [reason, line] of [
      [429, { nowDraft: true }],
      ['version_conflict', { nowDraft: false, offSchedule: true }],
      [429, { nowDraft: false, offSchedule: true }],
      [401, { nowDraft: false, offSchedule: true }],
    ] as const) {
      refuse.edit = reason;
      expect(await save('Edited', TUESDAY)).toMatchObject({ step: 'update', ...line });
    }
    refuse.schedule = 429;
    expect(await save('Edited', TUESDAY)).toMatchObject({ step: 'schedule', nowDraft: true });
  });

  it('does not call it one either when it reads that someone else edited it', async () => {
    const { save, post, refuse } = openedScheduled();
    refuse.schedule = 422;
    await save('Edited', TUESDAY);
    post.version += 1;
    refuse.edit = 429;
    expect(await save('Edited again', DRAFT)).toMatchObject({ nowDraft: false, offSchedule: true });
  });
});

describe('an opened post that waits for approval', () => {
  async function openedInReview(answer: { refuse: string } | { lose: Lost }) {
    const server = fakeServer();
    Object.assign(server.post, { publishSummary: 'in_review', text: 'Hello' });
    const fingerprint = formFingerprint(input('Hello'));
    const start = { post: asPost(structuredClone(server.post)), fingerprint };
    const submit = createSubmitter(server.client, 'ws_1', start);
    if ('refuse' in answer) server.refuse.request = answer.refuse;
    else server.lose.request = answer.lose;
    const asked = { when: MONDAY, request: { note: 'please' } };
    await submit(input('Hello', asked)).catch(() => undefined);
    server.steps.length = 0;
    return { ...server, keep: () => submit(input('Hello', { when: DRAFT, tags: ['tag_1'] })) };
  }

  it('gets its new tags with Keep as draft after another request was refused', async () => {
    const { keep, steps } = await openedInReview({ refuse: 'conflict' });
    await keep();
    expect(steps).toEqual(['read', 'tags']);
  });

  it('stops for that once someone else made more of it', async () => {
    const { keep, post } = await openedInReview({ refuse: 'conflict' });
    post.version += 1;
    await expect(keep()).rejects.toMatchObject({ cause: { name: 'EarlierTryError' } });
  });

  it('stops for that while another request is in doubt', async () => {
    const { keep } = await openedInReview({ lose: 'never arrived' });
    await expect(keep()).rejects.toMatchObject({ cause: { name: 'EarlierTryError' } });
  });
});

describe('what closing the form leaves behind', () => {
  const failed = async (server: FakeServer, step: 'create' | 'schedule', answer: Lost | number) => {
    if (typeof answer === 'number') server.refuse[step] = answer;
    else server.lose[step] = answer;
    const submit = createSubmitter(server.client, 'ws_1');
    return await submit(input('Hello', { when: MONDAY })).catch((caught: unknown) => caught);
  };

  it.each([
    ['create', 422, null],
    ['create', 'committed', { postId: null }],
    ['schedule', 422, { postId: 'post_1' }],
    ['schedule', 'committed', { postId: 'post_1' }],
  ] as const)('of a new post after %s: %s', async (step, answer, kept) => {
    expect(await failed(fakeServer(), step, answer)).toMatchObject({ kept });
  });

  it.each([
    ['nothing of a refused move', { refuse: { reschedule: 422 } }, 'Hello', null],
    ['a move without an answer', { lose: { reschedule: 'late' } }, 'Hello', { postId: 'post_1' }],
    ['what was unscheduled', { refuse: { edit: 422 } }, 'Edited', { postId: 'post_1' }],
  ] as const)('of an opened post: %s', async (_, answers, text, kept) => {
    const server = openedScheduled();
    Object.assign(server.refuse, 'refuse' in answers ? answers.refuse : {});
    Object.assign(server.lose, 'lose' in answers ? answers.lose : {});
    expect(await server.save(text, TUESDAY)).toMatchObject({ kept });
  });
});
