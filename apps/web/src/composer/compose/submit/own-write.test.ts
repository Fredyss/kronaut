import { describe, expect, it } from 'vitest';
import {
  ASAP,
  DRAFT,
  MONDAY,
  onPost,
  openedDraft,
  openedScheduled,
  SCHEDULED,
  TUESDAY,
  WEDNESDAY,
} from './testing/opened.ts';
import type { Lost } from './testing/server.ts';
import { opened } from './testing.ts';

const CONFLICT = { cause: { code: 'version_conflict' } };
const STOPPED = { cause: { name: 'EarlierTryError' } };
const NOTE = { note: 'please' };
const [OWN] = opened('draft').destinations;
const CANCELED = { id: 'dest_b', accountId: 'acct_b', variant: null, state: 'canceled' };

describe('the own write that got no answer', () => {
  it('is known when it moved the post', async () => {
    const { save, steps, post, lose } = openedScheduled();
    lose.reschedule = 'committed';
    await save('Hello', TUESDAY);
    steps.length = 0;
    await save('Hello', DRAFT);
    expect(steps).toEqual(['read', 'unschedule']);
    expect(post.publishSummary).toBe('draft');
  });

  it('is known when it asked for approval without a fixed time', async () => {
    const { save, post, lose } = openedDraft();
    lose.request = 'committed';
    await save('Hello', ASAP, NOTE);
    expect(post.publishSummary).toBe('in_review');
    await save('Edited', DRAFT);
    expect(post).toMatchObject({
      publishSummary: 'draft',
      text: expect.stringContaining('Edited'),
    });
  });

  it.each([
    ['a schedule', openedDraft, 'schedule', 1],
    ['a move', openedScheduled, 'reschedule', 2],
  ] as const)(
    'is not taken for the request of someone else for the same time: %s',
    async (_, start, step, versions) => {
      const { save, post, lose } = start();
      lose[step] = 'never arrived';
      await save('Hello', TUESDAY);
      const theirs = { ...onPost(TUESDAY), publishSummary: 'in_review' };
      const { destinations } = opened('draft');
      Object.assign(post, { ...theirs, destinations, version: post.version + versions });
      expect(await save('Edited', DRAFT)).toMatchObject(CONFLICT);
      expect(post).toMatchObject(theirs);
    },
  );

  it.each([
    ['scheduled it', { ...SCHEDULED, ...onPost(WEDNESDAY) }],
    ['had their request approved', { ...onPost(WEDNESDAY), approval: { postVersion: 2 } }],
  ])('is no empty edit when someone else %s', async (_, theirs) => {
    const { save, post, lose } = openedDraft();
    lose.schedule = 'never arrived';
    await save('Hello', MONDAY);
    lose.edit = 'never arrived';
    expect(await save('Hello', DRAFT)).toMatchObject({ step: 'update' });
    Object.assign(post, { ...theirs, version: 2 });
    expect(await save('Edited', DRAFT)).toMatchObject(CONFLICT);
    expect(post).toMatchObject(theirs);
  });

  it('still stops Keep as draft when its request waits for approval and an edit was refused', async () => {
    const { save, post, lose, refuse } = openedDraft();
    lose.request = 'committed';
    await save('Hello', MONDAY, NOTE);
    for (const _ of [1, 2]) {
      refuse.edit = 429;
      expect(await save('Edited', DRAFT)).toMatchObject({ step: 'update' });
    }
    for (const _ of [1, 2]) expect(await save('Hello', DRAFT)).toMatchObject(STOPPED);
    expect(post.publishSummary).toBe('in_review');
  });
});

describe('an old answer to taking the post out of the schedule', () => {
  it('is not trusted once someone else scheduled it again', async () => {
    const { save, post, lose, refuse } = openedScheduled();
    lose.unschedule = 'committed';
    await save('Edited', TUESDAY);
    Object.assign(post, { ...SCHEDULED, ...onPost(WEDNESDAY), version: post.version + 1 });
    refuse.edit = 429;
    expect(await save('Edited', TUESDAY)).toMatchObject({ step: 'update', nowDraft: false });
    expect(await save('Hello', DRAFT)).toMatchObject(CONFLICT);
  });
});

describe('an edit that got no answer and was taken back', () => {
  it('leaves the canceled channel on the post', async () => {
    const destinations = [OWN, CANCELED];
    const { save, steps, post, lose, arrive } = openedDraft({ destinations });
    lose.edit = 'late';
    await save('Edited', DRAFT);
    steps.length = 0;
    await save('Hello', DRAFT);
    arrive();
    expect(steps).toEqual(['read', 'edit']);
    expect(post).toMatchObject({ text: 'Hello', destinations });
  });

  it('leaves the open request', async () => {
    const { save, post, lose } = openedDraft({ publishSummary: 'in_review' });
    lose.edit = 'never arrived';
    await save('Edited', DRAFT);
    expect(await save('Hello', DRAFT)).toMatchObject(STOPPED);
    expect(post).toMatchObject({ text: 'Hello', publishSummary: 'in_review' });
  });

  it.each(['committed', 'behind the read'] as const)(
    'is not called taken back when it went through: %s',
    async (fate) => {
      const { save, post, lose } = openedDraft();
      lose.edit = fate;
      await save('Edited', DRAFT);
      for (const _ of [1, 2]) expect(await save('Hello', DRAFT)).toMatchObject(CONFLICT);
      expect(post.text).toContain('Edited');
    },
  );
});

it('shows the draft of someone else once they took back their schedule', async () => {
  const { save, post, lose } = openedDraft();
  lose.schedule = 'never arrived';
  await save('Hello', MONDAY);
  Object.assign(post, { ...SCHEDULED, ...onPost(WEDNESDAY), version: 2 });
  expect(await save('Hello', DRAFT)).toMatchObject(CONFLICT);
  const { destinations } = opened('draft');
  Object.assign(post, {
    destinations,
    publishSummary: 'draft',
    text: 'by someone else',
    version: 3,
  });
  expect(await save('Hello', DRAFT)).toMatchObject({ text: 'by someone else', version: 3 });
});

describe('a post that is canceled everywhere', () => {
  const fields = { ...onPost(MONDAY), destinations: [{ ...OWN, state: 'canceled' }] };
  const start = () => openedDraft({ ...fields, publishSummary: 'canceled' });

  it.each(
    (['committed', 'never arrived', 'late'] satisfies Lost[]).flatMap((fate) =>
      [DRAFT, MONDAY, TUESDAY].map((when) => [fate, when] as const),
    ),
  )('is saved again after its edit got no answer: %s, %o', async (fate, when) => {
    const { save, post, lose, arrive } = start();
    lose.edit = fate;
    expect(await save('Edited', DRAFT)).toMatchObject({ step: 'update' });
    await save('Edited', when);
    arrive();
    const publishSummary = when === DRAFT ? 'draft' : 'scheduled';
    expect(post).toMatchObject({ publishSummary, text: expect.stringContaining('Edited') });
  });

  it('is not written over when someone else canceled it since', async () => {
    const { save, post, lose } = start();
    lose.edit = 'never arrived';
    await save('Edited', DRAFT);
    post.version += 2;
    expect(await save('Edited', DRAFT)).toMatchObject(STOPPED);
  });
});
