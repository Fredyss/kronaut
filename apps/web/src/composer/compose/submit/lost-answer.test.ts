import { describe, expect, it } from 'vitest';
import type { ComposeInput, ComposeWhen } from './compose-input.ts';
import { formFingerprint } from './draft-body.ts';
import { createSubmitter } from './submit.ts';
import { EarlierTryError, SubmitError } from './submit-error.ts';
import { type FakeServer, fakeServer, type Lost } from './testing/server.ts';
import { asPost, input, opened, POST_PATH, stubbed } from './testing.ts';

const DRAFT: ComposeWhen = { mode: 'draft' };
const at = (scheduleLocal: string) => ({
  mode: 'instant' as const,
  scheduleLocal,
  scheduleTz: 'Europe/Vienna',
});
const MONDAY = at('2999-03-04T09:30');
const TUESDAY = at('2999-03-05T09:30');
const WEEKLY: ComposeWhen = { ...MONDAY, repeat: { freq: 'weekly' } };
const ASAP: ComposeWhen = { mode: 'asap' };
const ASKED = { when: MONDAY, request: { note: 'please' } };

async function afterLost(fate: Lost, first: Partial<ComposeInput>) {
  const server = fakeServer();
  server.lose[first.request === undefined ? 'schedule' : 'request'] = fate;
  const submit = createSubmitter(server.client, 'ws_1');
  await expect(submit(input('Hello', first))).rejects.toBeInstanceOf(SubmitError);
  server.steps.length = 0;
  return { ...server, submit };
}

describe('a new post whose schedule got no answer', () => {
  it('takes the schedule back for Keep as draft', async () => {
    const { submit, steps, post } = await afterLost('committed', { when: MONDAY });
    await submit(input('Hello', { when: DRAFT }));
    expect(steps).toEqual(['read', 'unschedule']);
    expect(post.publishSummary).toBe('draft');
  });

  it('saves the edited text too when it takes the schedule back', async () => {
    const { submit, steps, post } = await afterLost('committed', { when: MONDAY });
    await submit(input('Edited', { when: DRAFT }));
    expect(steps).toEqual(['read', 'unschedule', 'edit']);
    expect(post).toMatchObject({
      publishSummary: 'draft',
      text: expect.stringContaining('Edited'),
    });
  });

  it('keeps the draft when the schedule arrives after Keep as draft', async () => {
    const { submit, arrive, steps, post } = await afterLost('late', { when: MONDAY });
    await submit(input('Hello', { when: DRAFT }));
    arrive();
    expect(steps).toEqual(['read', 'edit']);
    expect(post.publishSummary).toBe('draft');
  });

  it('moves the schedule to the new time', async () => {
    const { submit, steps, post } = await afterLost('committed', { when: MONDAY });
    const saved = await submit(input('Hello', { when: TUESDAY }));
    expect(steps).toEqual(['read', 'reschedule']);
    expect(saved).toMatchObject({ scheduleLocal: '2999-03-05T09:30' });
    expect(post.scheduleLocal).toBe('2999-03-05T09:30');
  });

  it('keeps the new time when the first schedule arrives after it', async () => {
    const { submit, arrive, steps, post } = await afterLost('late', { when: MONDAY });
    await submit(input('Hello', { when: TUESDAY }));
    arrive();
    expect(steps).toEqual(['read', 'edit', 'schedule']);
    expect(post.scheduleLocal).toBe('2999-03-05T09:30');
  });

  it.each([
    ['as soon as possible', { mode: 'asap' }, 'asap'],
    ['in the queue', { mode: 'queue' }, 'local_per_destination'],
  ] as const)('schedules it %s instead', async (_, when, scheduleMode) => {
    const { submit, steps, post } = await afterLost('committed', { when: MONDAY });
    await submit(input('Hello', { when }));
    expect(steps).toEqual(['read', 'unschedule', 'schedule']);
    expect(post).toMatchObject({ publishSummary: 'scheduled', scheduleMode });
  });

  it('starts a series at the same time instead of calling it done', async () => {
    const { submit, steps, post } = await afterLost('committed', { when: MONDAY });
    await submit(input('Hello', { when: WEEKLY }));
    expect(steps).toEqual(['read', 'unschedule', 'schedule']);
    expect(post.seriesId).toBe('series_1');
  });

  it('schedules edited text at the same time', async () => {
    const { submit, steps, post } = await afterLost('committed', { when: MONDAY });
    await submit(input('Edited', { when: MONDAY }));
    expect(steps).toEqual(['read', 'unschedule', 'edit', 'schedule']);
    expect(post).toMatchObject({
      publishSummary: 'scheduled',
      text: expect.stringContaining('Edited'),
    });
  });

  it.each(['committed', 'never arrived'] as const)(
    'sends the same request again under its key when the first %s',
    async (fate) => {
      const { submit, steps, post } = await afterLost(fate, { when: MONDAY });
      await submit(input('Hello', { when: MONDAY }));
      expect(steps).toEqual(['schedule']);
      expect(post).toMatchObject({ publishSummary: 'scheduled', version: 2 });
    },
  );

  it('saves changed tags of what it moves', async () => {
    const { submit, steps } = await afterLost('committed', { when: MONDAY });
    await submit(input('Hello', { when: TUESDAY, tags: ['tag_1'] }));
    expect(steps).toEqual(['read', 'tags', 'reschedule']);
  });

  it.each([
    ['the same time', MONDAY],
    ['another time', TUESDAY],
  ])('does not call it a draft when its tags fail before %s', async (_, when) => {
    const { submit, post, lose } = await afterLost('committed', { when: MONDAY });
    lose.tags = 'never arrived';
    const form = input('Hello', { when, tags: ['tag_1'] });
    await expect(submit(form)).rejects.toMatchObject({ step: 'tags_opened' });
    expect(post.scheduleLocal).toBe(MONDAY.scheduleLocal);
  });

  it.each([
    ['a fixed time', MONDAY, ['read', 'edit', 'schedule']],
    ['as soon as possible', ASAP, ['read', 'edit', 'schedule']],
  ])('schedules it again after Keep as draft got no answer: %s', async (_, when, expected) => {
    const { submit, steps, post, lose } = await afterLost('committed', { when });
    lose.unschedule = 'committed';
    await submit(input('Hello', { when: DRAFT })).catch(() => undefined);
    steps.length = 0;
    await submit(input('Hello', { when }));
    expect(steps).toEqual(expected);
    expect(post.publishSummary).toBe('scheduled');
  });

  it('writes the same time again while taking it back may still arrive', async () => {
    const { submit, arrive, steps, post, lose } = await afterLost('committed', { when: MONDAY });
    lose.unschedule = 'late';
    await submit(input('Hello', { when: DRAFT })).catch(() => undefined);
    steps.length = 0;
    await submit(input('Hello', { when: MONDAY }));
    arrive();
    expect(steps).toEqual(['read', 'reschedule']);
    expect(post.publishSummary).toBe('scheduled');
  });

  describe('says that it is a draft now', () => {
    async function unscheduled(lost: 'edit' | 'schedule', fate: Lost = 'committed') {
      const server = await afterLost('committed', { when: MONDAY });
      server.lose[lost] = fate;
      const failed = (when: ComposeWhen, tags: readonly string[] = []) =>
        server.submit(input('Edited', { when, tags })).catch((caught: unknown) => caught);
      return { ...server, failed, first: await failed(TUESDAY) };
    }

    it('after an edit that got no answer, but not once it went out', async () => {
      const { first, failed, post } = await unscheduled('edit');
      expect(first).toMatchObject({ step: 'update', nowDraft: true });
      post.publishSummary = 'completed_all';
      expect(await failed(DRAFT)).toMatchObject({ nowDraft: false });
    });

    it('not after an edit while an earlier schedule may still arrive', async () => {
      const { failed, lose } = await unscheduled('schedule', 'late');
      lose.edit = 'never arrived';
      expect(await failed(DRAFT)).toMatchObject({ step: 'update', nowDraft: false });
    });

    it('never after a schedule that got no answer, nor once it reads as scheduled', async () => {
      const { first, failed, lose } = await unscheduled('schedule');
      expect(first).toMatchObject({ step: 'schedule', nowDraft: false });
      lose.tags = 'never arrived';
      expect(await failed(MONDAY, ['tag_1'])).toMatchObject({ nowDraft: false });
    });
  });

  it('sends nothing more when a move without an answer went through', async () => {
    const { submit, steps, lose } = await afterLost('committed', { when: MONDAY });
    lose.reschedule = 'committed';
    await submit(input('Hello', { when: TUESDAY })).catch(() => undefined);
    steps.length = 0;
    await submit(input('Hello', { when: TUESDAY }));
    expect(steps).toEqual(['read']);
  });

  it('sends its tags again after they got no answer', async () => {
    const { submit, steps, lose } = await afterLost('committed', { when: MONDAY });
    lose.tags = 'committed';
    await submit(input('Hello', { when: TUESDAY, tags: ['tag_1'] })).catch(() => undefined);
    steps.length = 0;
    await submit(input('Hello', { when: TUESDAY }));
    expect(steps).toEqual(['tags', 'reschedule']);
  });

  it('still takes it back after the same save sent its tags and was refused', async () => {
    const { submit, steps, post, refuse } = await afterLost('committed', { when: MONDAY });
    refuse.schedule = 401;
    await submit(input('Hello', { when: MONDAY, tags: ['tag_1'] })).catch(() => undefined);
    steps.length = 0;
    await submit(input('Hello', { when: DRAFT, tags: ['tag_1'] }));
    expect(steps).toEqual(['read', 'unschedule']);
    expect(post.publishSummary).toBe('draft');
  });

  it('trusts its copy of the post again once a later write went through', async () => {
    const { submit, steps, refuse } = await afterLost('never arrived', { when: MONDAY });
    refuse.schedule = 422;
    await submit(input('Hello', { when: TUESDAY })).catch(() => undefined);
    steps.length = 0;
    await submit(input('Hello', { when: DRAFT }));
    expect(steps).toEqual([]);
  });

  it('reads the post again after a move that got no answer either', async () => {
    const { submit, steps, post, lose } = await afterLost('committed', { when: MONDAY });
    lose.reschedule = 'committed';
    await submit(input('Hello', { when: TUESDAY })).catch(() => undefined);
    steps.length = 0;
    await submit(input('Hello', { when: DRAFT }));
    expect(steps).toEqual(['read', 'unschedule']);
    expect(post.publishSummary).toBe('draft');
  });

  it.each([
    ['in_progress', DRAFT],
    ['completed_all', DRAFT],
    ['needs_action', TUESDAY],
    ['canceled', TUESDAY],
  ])('stops each time and names the post once it is %s', async (summary, when) => {
    const { submit, steps, post } = await afterLost('committed', { when: ASAP });
    post.publishSummary = summary;
    for (const _ of [1, 2]) {
      const error = await submit(input('Hello', { when })).catch((caught: unknown) => caught);
      expect(error).toMatchObject({ cause: { name: 'EarlierTryError', postId: 'post_1' } });
    }
    expect(steps).toEqual(['read', 'read']);
  });

  it('leaves a series that it started alone', async () => {
    const { submit, steps, post } = await afterLost('committed', { when: WEEKLY });
    const error = await submit(input('Hello', { when: DRAFT })).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ cause: expect.any(EarlierTryError) });
    expect(steps).toEqual(['read']);
    expect(post.publishSummary).toBe('scheduled');
  });

  it('still takes the same request again after it stopped', async () => {
    const { submit, steps, post } = await afterLost('committed', { when: ASAP });
    post.publishSummary = 'in_progress';
    await submit(input('Hello', { when: DRAFT })).catch(() => undefined);
    const saved = await submit(input('Hello', { when: ASAP }));
    expect(steps).toEqual(['read', 'schedule']);
    expect(saved.id).toBe('post_1');
  });
});

describe('a new post whose approval request got no answer', () => {
  it.each(['in_review', 'draft', 'scheduled'])(
    'stops for a series that it started, with the post now %s',
    async (summary) => {
      const { submit, steps, post } = await afterLost('committed', { ...ASKED, when: WEEKLY });
      post.publishSummary = summary;
      const error = await submit(input('Edited', { when: DRAFT })).catch((e: unknown) => e);
      expect(error).toMatchObject({ cause: expect.any(EarlierTryError) });
      expect(steps).toEqual(['read']);
    },
  );

  it('stops for Keep as draft, because the request stays open', async () => {
    const { submit, steps } = await afterLost('committed', ASKED);
    const error = await submit(input('Hello', { when: DRAFT })).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ cause: expect.any(EarlierTryError) });
    expect(steps).toEqual(['read']);
  });

  it('stops for a series whose request arrives between the read and the edit', async () => {
    const { submit, steps, post } = await afterLost('behind the read', { ...ASKED, when: WEEKLY });
    const error = await submit(input('Hello', { when: DRAFT })).catch((e: unknown) => e);
    expect(error).toMatchObject({ cause: expect.any(EarlierTryError) });
    expect(steps).toEqual(['read', 'edit', 'read']);
    expect(post.publishSummary).toBe('in_review');
  });

  it('still stops for Keep as draft after an edit was refused', async () => {
    const { submit, steps, refuse } = await afterLost('committed', ASKED);
    refuse.edit = 429;
    await submit(input('Edited', { when: DRAFT })).catch(() => undefined);
    const error = await submit(input('Hello', { when: DRAFT })).catch((e: unknown) => e);
    expect(error).toMatchObject({ cause: expect.any(EarlierTryError) });
    expect(steps).toEqual(['read', 'edit', 'read']);
  });

  it('withdraws it with edited text', async () => {
    const { submit, steps, post } = await afterLost('committed', ASKED);
    await submit(input('Edited', { when: DRAFT }));
    expect(steps).toEqual(['read', 'edit']);
    expect(post.publishSummary).toBe('draft');
  });

  it('sends the same request again under its key', async () => {
    const { submit, steps, post } = await afterLost('committed', ASKED);
    await submit(input('Hello', ASKED));
    expect(steps).toEqual(['request']);
    expect(post).toMatchObject({ publishSummary: 'in_review', version: 2 });
  });
});

describe('a new post whose state refused a save', () => {
  async function refusedOnce() {
    const server = fakeServer();
    const submit = createSubmitter(server.client, 'ws_1');
    await submit(input('Hello', { when: DRAFT }));
    server.post.publishSummary = 'completed_all';
    const error = await submit(input('Hello', { when: MONDAY })).catch((e: unknown) => e);
    expect(error).toMatchObject({ outdated: true });
    server.steps.length = 0;
    return { ...server, save: () => submit(input('Hello', { when: MONDAY })) };
  }

  it('is read first from then on, and stops each time once it went out', async () => {
    const { save, steps } = await refusedOnce();
    for (const _ of [1, 2]) {
      await expect(save()).rejects.toMatchObject({ cause: expect.any(EarlierTryError) });
    }
    expect(steps).toEqual(['read', 'read']);
  });

  it('gets the text of the form again when it is a draft', async () => {
    const { save, steps, post } = await refusedOnce();
    Object.assign(post, { publishSummary: 'draft', version: 5, text: 'by someone else' });
    await save();
    expect(steps).toEqual(['read', 'edit', 'schedule']);
    expect(post.text).toContain('Hello');
  });

  it('gets the text of the form again when someone else scheduled it with another', async () => {
    const { save, steps, post } = await refusedOnce();
    const destinations = post.destinations.map((d) => ({ ...d, state: 'scheduled' }));
    Object.assign(post, { ...MONDAY, scheduleMode: 'instant', publishSummary: 'scheduled' });
    Object.assign(post, { destinations, version: 5, text: 'by someone else' });
    await save();
    expect(steps).toEqual(['read', 'unschedule', 'edit', 'schedule']);
    expect(post.text).toContain('Hello');
  });

  it.each(['version_conflict', 'not_editable', 'conflict', 'destination_live'])(
    'is read before the save after %s',
    async (code) => {
      const { client, sent } = stubbed(({ line }) =>
        line.startsWith('PATCH')
          ? Response.json({ error: { code, message: '' } }, { status: 409 })
          : undefined,
      );
      const submit = createSubmitter(client, 'ws_1');
      await submit(input('Hello', { when: DRAFT }));
      await submit(input('Edited', { when: DRAFT })).catch(() => undefined);
      sent.length = 0;
      await submit(input('Edited', { when: DRAFT })).catch(() => undefined);
      expect(sent[0]?.line).toBe(`GET ${POST_PATH}`);
    },
  );
});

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

  it('keeps its canceled channel', async () => {
    const canceled = { id: 'dest_b', accountId: 'acct_b', variant: null, state: 'canceled' };
    const [own] = opened('draft').destinations;
    const fields = { destinations: [own, canceled] };
    const { submit, steps } = await openedAfterLost('never arrived', MONDAY, fields);
    await submit(input('Hello', { when: DRAFT }));
    expect(steps).toEqual(['read']);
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
  it('stops for Keep as draft when it went out after its move was refused', async () => {
    const { save, post, refuse } = openedScheduled();
    refuse.reschedule = 422;
    await save('Hello', TUESDAY);
    post.publishSummary = 'completed_all';
    expect(await save('Hello', DRAFT)).toMatchObject({
      cause: { name: 'EarlierTryError', postId: 'post_1' },
    });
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

describe('a new post that may have been created', () => {
  it.each([401, 403, 409, 429])('is not created twice after a %s', async (status) => {
    const { client, steps, lose, refuse } = fakeServer();
    const submit = createSubmitter(client, 'ws_1');
    lose.create = 'committed';
    await submit(input('Hello', { when: DRAFT })).catch(() => undefined);
    refuse.create = status;
    await expect(submit(input('Edited', { when: DRAFT }))).rejects.toMatchObject({
      step: 'create',
      kept: { postId: null },
    });
    await submit(input('Edited', { when: DRAFT }));
    expect(steps).toEqual(['create', 'create', 'create', 'edit']);
  });
});
