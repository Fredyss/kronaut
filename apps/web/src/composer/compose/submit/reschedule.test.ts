import { describe, expect, it } from 'vitest';
import { consentMode } from '../consent/use-compose-consent.ts';
import type { ComposeWhen } from './compose-input.ts';
import {
  asPost,
  conflictOn,
  harness,
  input,
  opened,
  POST_PATH,
  type Sent,
  voidedPost,
} from './testing.ts';

describe('changing only the time of a scheduled post', () => {
  const FIXED = {
    scheduleMode: 'instant',
    scheduleLocal: '2999-03-01T09:30:00',
    scheduleTz: 'Europe/Vienna',
  };
  const at = (scheduleLocal: string): ComposeWhen => ({
    mode: 'instant',
    scheduleLocal,
    scheduleTz: 'Europe/Vienna',
  });
  const moved = at('2999-03-02T10:45');
  const note = { note: 'please' };
  const outside = () => {
    const details = [{ path: 'body.scheduleLocal', code: 'outside_approved_schedule' }];
    const error = { code: 'unprocessable', message: '', details };
    return Response.json({ error }, { status: 422 });
  };
  const refusing = ({ line }: Sent) => (line.endsWith('/reschedule') ? outside() : undefined);

  it('writes nothing when nothing changed', async () => {
    const { submit, lines } = harness('scheduled', undefined, FIXED);
    await submit(input('Hello', { when: at('2999-03-01T09:30') }));
    expect(lines()).toEqual([]);
  });

  it('writes nothing for an unchanged queue post', async () => {
    const queued = { scheduleMode: 'local_per_destination' };
    const { submit, lines } = harness('scheduled', undefined, queued);
    await submit(input('Hello', { when: { mode: 'queue' } }));
    expect(lines()).toEqual([]);
  });

  it('reschedules without unscheduling or requesting approval', async () => {
    const { submit, sent } = harness('scheduled', undefined, FIXED);
    await submit(input('Hello', { when: moved, request: note }));
    expect(sent).toEqual([
      {
        line: `POST ${POST_PATH}/reschedule`,
        body: {
          expectedVersion: 3,
          scheduleLocal: '2999-03-02T10:45',
          scheduleTz: 'Europe/Vienna',
        },
      },
    ]);
  });

  const consent = {
    privacyLevel: 'SELF_ONLY',
    allowComment: false,
    allowDuet: false,
    allowStitch: false,
    disclosure: { yourBrand: false, brandedContent: false },
  } as const;
  const given = new Map([['acct_a', consent]]);

  it('sends the TikTok consent with a reschedule, keyed by destination', async () => {
    const { submit, sent } = harness('scheduled', undefined, FIXED);
    await submit(input('Hello', { when: moved, consent: given }));
    expect(sent[0]?.body).toMatchObject({ consent: { dest_a: consent } });
  });

  it('reschedules to the same time to send a freshly picked consent', async () => {
    const { submit, sent } = harness('scheduled', undefined, FIXED);
    await submit(input('Hello', { when: at('2999-03-01T09:30'), consent: given }));
    expect(sent.map((call) => call.line)).toEqual([`POST ${POST_PATH}/reschedule`]);
    expect(sent[0]?.body).toMatchObject({ consent: { dest_a: consent } });
  });

  it.each([
    ['asap', 'asap'],
    ['queue', 'local_per_destination'],
  ] as const)(
    'leaves an unchanged %s post alone, as no move can carry a consent',
    async (mode, scheduleMode) => {
      const { submit, lines } = harness('scheduled', undefined, { scheduleMode });
      await submit(input('Hello', { when: { mode }, consent: given }));
      expect(lines()).toEqual([]);
    },
  );

  it('sends consent on a reschedule only for scheduled destinations', async () => {
    const published = { id: 'dest_b', accountId: 'acct_b', variant: null, state: 'published' };
    const destinations = [opened('scheduled').destinations[0], published];
    const { submit, sent } = harness('scheduled', undefined, { ...FIXED, destinations });
    const both = new Map([...given, ['acct_b', consent]]);
    await submit(input('Hello', { when: moved, consent: both }));
    expect(sent[0]?.body.consent).toEqual({ dest_a: consent });
  });

  it('writes nothing at the same time when no scheduled destination takes the consent', async () => {
    const { submit, lines } = harness('scheduled', undefined, FIXED);
    const other = new Map([['acct_b', consent]]);
    await submit(input('Hello', { when: at('2999-03-01T09:30'), consent: other }));
    expect(lines()).toEqual([]);
  });

  it('names the channels of a refusal in the order of the post', async () => {
    const [kept] = opened('scheduled').destinations;
    const destinations = [{ ...kept, id: 'dest_b', accountId: 'acct_b', state: 'canceled' }, kept];
    const { submit } = harness('scheduled', refusing, { ...FIXED, destinations });
    await expect(submit(input('Hello', { when: moved }))).rejects.toMatchObject({
      step: 'schedule',
      destinations: [{ accountId: 'acct_b' }, { accountId: 'acct_a' }],
    });
  });

  it('reschedules a queue post given a fixed time', async () => {
    const queued = { scheduleMode: 'local_per_destination' };
    const { submit, lines } = harness('scheduled', undefined, queued);
    await submit(input('Hello', { when: moved }));
    expect(lines()).toEqual([`POST ${POST_PATH}/reschedule`]);
  });

  it('schedules the new time when an ended standing approval left nothing to move', async () => {
    const { submit, lines } = harness('scheduled', conflictOn('/reschedule', voidedPost()), FIXED);
    await submit(input('Hello', { when: moved }));
    expect(lines()).toEqual([
      `POST ${POST_PATH}/reschedule`,
      `GET ${POST_PATH}`,
      `POST ${POST_PATH}/schedule`,
    ]);
  });

  it('offers the consent panels on an asap post that was voided and then refused', async () => {
    const asap = { scheduleMode: 'asap' };
    const voided = conflictOn('/reschedule', voidedPost());
    const stub = (sent: Sent) => (sent.line.endsWith('/schedule') ? outside() : voided(sent));
    const { submit } = harness('scheduled', stub, asap);
    const failure = await submit(input('Hello', { when: moved })).catch(
      (caught: unknown) => caught,
    );

    const scope = {
      when: { mode: 'asap' },
      requesting: false,
      edited: { post: asPost({ ...opened('scheduled'), ...asap }), changed: false },
      failure,
    } as unknown as Parameters<typeof consentMode>[0];
    const tiktok = [{ id: 'acct_a' }] as unknown as Parameters<typeof consentMode>[1];
    expect(consentMode(scope, tiktok, false)).toBe('panels');
  });

  it('keeps the unschedule flow when the content changed too', async () => {
    const { submit, lines } = harness('scheduled', undefined, FIXED);
    await submit(input('Edited', { when: moved }));
    expect(lines()).toEqual([
      `POST ${POST_PATH}/unschedule`,
      `PATCH ${POST_PATH}`,
      `POST ${POST_PATH}/schedule`,
    ]);
  });

  it('surfaces a time outside the approved schedule, then runs the request from there', async () => {
    const { submit, lines } = harness('scheduled', refusing, FIXED);
    const error = await submit(input('Hello', { when: moved })).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ step: 'schedule', unscheduled: false });
    expect(lines()).toEqual([`POST ${POST_PATH}/reschedule`]);

    await submit(input('Hello', { when: moved, request: note }));
    expect(lines().slice(1)).toEqual([
      `POST ${POST_PATH}/unschedule`,
      `POST ${POST_PATH}/approval-requests`,
    ]);
  });

  it('tries a reschedule again for a different time', async () => {
    const { submit, lines } = harness('scheduled', refusing, FIXED);
    await submit(input('Hello', { when: moved })).catch(() => undefined);
    const later = at('2999-03-03T10:45');
    await submit(input('Hello', { when: later, request: note })).catch(() => undefined);
    expect(lines()).toEqual([`POST ${POST_PATH}/reschedule`, `POST ${POST_PATH}/reschedule`]);
  });
});
