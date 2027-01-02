import { createApiClient } from '@kronaut/sdk';
import { describe, expect, it } from 'vitest';
import { EMPTY_DOC } from '../../../records/posts/doc.ts';
import { createSubmitter } from './submit.ts';
import { SubmitError } from './submit-error.ts';
import {
  conflict,
  conflictOn,
  harness,
  input,
  opened,
  POST_PATH,
  type Sent,
  type Stub,
  stubbed,
  voidedPost,
} from './testing.ts';

describe('saving an opened post', () => {
  it('skips the PATCH when the content is unchanged', async () => {
    const { submit, lines } = harness('draft');
    await submit(input('Hello'));
    expect(lines()).toEqual([`POST ${POST_PATH}/schedule`]);
  });

  it('writes nothing for unchanged content kept as a draft', async () => {
    const { submit, lines } = harness('draft');
    await submit(input('Hello', { when: { mode: 'draft' } }));
    expect(lines()).toEqual([]);
  });

  it('sends a canceled post through a PATCH even when unchanged, to revive it', async () => {
    const { submit, lines } = harness('canceled');
    await submit(input('Hello'));
    expect(lines()).toEqual([`PATCH ${POST_PATH}`, `POST ${POST_PATH}/schedule`]);
  });

  it('unschedules, patches and schedules a scheduled post in order, on the right versions', async () => {
    const { submit, sent } = harness('scheduled');
    await submit(input('Edited'));
    expect(sent.map((call) => [call.line, call.body.expectedVersion])).toEqual([
      [`POST ${POST_PATH}/unschedule`, 3],
      [`PATCH ${POST_PATH}`, 4],
      [`POST ${POST_PATH}/schedule`, 5],
    ]);
  });

  it('stops a scheduled post kept as a draft after the PATCH', async () => {
    const { submit, lines } = harness('scheduled');
    await submit(input('Edited', { when: { mode: 'draft' } }));
    expect(lines()).toEqual([`POST ${POST_PATH}/unschedule`, `PATCH ${POST_PATH}`]);
  });

  it('keeps the settings and delivery mode on the PATCH', async () => {
    const { submit, sent } = harness('draft');
    await submit(input('Edited'));
    expect(sent[0]?.body).toMatchObject({
      destinations: [{ accountId: 'acct_a', settings: { reel: true }, deliveryMode: 'reminder' }],
      items: [{ media: [{ mediaId: 'm1' }] }],
    });
  });

  it('never retries a version conflict on the first write', async () => {
    const { submit, lines } = harness('draft', ({ line }) =>
      line.startsWith('PATCH') ? conflict() : undefined,
    );
    const error = await submit(input('Edited')).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SubmitError);
    expect(error).toMatchObject({ step: 'update', cause: { code: 'version_conflict' } });
    expect(lines()).toEqual([`PATCH ${POST_PATH}`]);
  });

  it('never retries a version conflict on the unschedule', async () => {
    const { submit, lines } = harness('scheduled', ({ line }) =>
      line.endsWith('/unschedule') ? conflict() : undefined,
    );
    const error = await submit(input('Edited')).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ step: 'unschedule', unscheduled: false });
    expect(lines()).toEqual([`POST ${POST_PATH}/unschedule`]);
  });

  it('saves on the server copy when an ended standing approval left nothing to unschedule', async () => {
    const { submit, sent, lines } = harness('scheduled', conflictOn('/unschedule', voidedPost()));
    await submit(input('Edited'));
    expect(lines()).toEqual([
      `POST ${POST_PATH}/unschedule`,
      `GET ${POST_PATH}`,
      `PATCH ${POST_PATH}`,
      `POST ${POST_PATH}/schedule`,
    ]);
    expect(sent[2]?.body.expectedVersion).toBe(3);
  });

  it('calls it a draft after that conflict, also when an earlier save met one', async () => {
    const servers = [opened('scheduled'), voidedPost()];
    const { submit } = harness('scheduled', (sent) => {
      if (sent.line.startsWith('PATCH')) return new Response(null, { status: 429 });
      const stub = conflictOn('/unschedule', servers[0]);
      if (sent.line.startsWith('GET')) servers.shift();
      return stub(sent);
    });
    await submit(input('Edited')).catch(() => undefined);
    await expect(submit(input('Edited'))).rejects.toMatchObject({ step: 'update', nowDraft: true });
  });

  it.each([
    ['the post changed too', opened('draft', 5)],
    ['it was published meanwhile', opened('published')],
  ])('stops on that conflict when %s', async (_, server) => {
    const { submit, lines } = harness('scheduled', conflictOn('/unschedule', server));
    const error = await submit(input('Edited')).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ step: 'unschedule', cause: { code: 'conflict' } });
    expect(lines()).toEqual([`POST ${POST_PATH}/unschedule`, `GET ${POST_PATH}`]);
  });

  it('continues from the draft after a failure, without unscheduling twice', async () => {
    let failing = true;
    const { submit, sent, lines } = harness('scheduled', ({ line }) => {
      if (!line.startsWith('PATCH') || !failing) return undefined;
      failing = false;
      return Response.json({ error: { code: 'unprocessable', message: '' } }, { status: 422 });
    });
    const error = await submit(input('Edited')).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ step: 'update', unscheduled: true });

    await submit(input('Edited'));
    expect(lines()).toEqual([
      `POST ${POST_PATH}/unschedule`,
      `PATCH ${POST_PATH}`,
      `PATCH ${POST_PATH}`,
      `POST ${POST_PATH}/schedule`,
    ]);
    expect(sent[2]?.body.expectedVersion).toBe(4);
  });
});

describe('saving next to a canceled destination', () => {
  const canceled = { accountId: 'acct_b', variant: null, state: 'canceled' };
  const mixed = { destinations: [opened('draft').destinations[0], canceled] };
  const own = input('Hello').destinations;
  const ticked = [...own, { accountId: 'acct_b', publishType: 'post', variant: null }];

  it('leaves it canceled while nothing changed, on Keep as draft too', async () => {
    const { submit, lines } = harness('draft', undefined, mixed);
    await submit(input('Hello', { when: { mode: 'draft' } }));
    expect(lines()).toEqual([]);
    await submit(input('Hello'));
    expect(lines()).toEqual([`POST ${POST_PATH}/schedule`]);
  });

  it('removes it with a changed save', async () => {
    const { submit, sent } = harness('draft', undefined, mixed);
    await submit(input('Edited', { when: { mode: 'draft' } }));
    expect(sent.map((call) => call.line)).toEqual([`PATCH ${POST_PATH}`]);
    expect(sent[0]?.body.destinations).toMatchObject([{ accountId: 'acct_a' }]);
  });

  it('brings it back when ticked', async () => {
    const { submit, sent } = harness('draft', undefined, mixed);
    await submit(input('Hello', { destinations: ticked, when: { mode: 'draft' } }));
    expect(sent.map((call) => call.line)).toEqual([`PATCH ${POST_PATH}`]);
    expect(sent[0]?.body.destinations).toMatchObject([
      { accountId: 'acct_a' },
      { accountId: 'acct_b' },
    ]);
  });
});

describe('keeping a draft after a schedule that may have committed', () => {
  const timedOut = () =>
    Response.json({ error: { code: 'unavailable', message: '' } }, { status: 503 });

  it('reads the post first and unschedules what committed', async () => {
    const { submit, sent, lines } = harness('draft', ({ line }) => {
      if (line.endsWith('/schedule')) return timedOut();
      const post = { ...opened('scheduled', 4), scheduleMode: 'asap' };
      return line.startsWith('GET') ? Response.json(post) : undefined;
    });
    await submit(input('Hello')).catch(() => undefined);
    await submit(input('Hello', { when: { mode: 'draft' } }));
    expect(lines()).toEqual([
      `POST ${POST_PATH}/schedule`,
      `GET ${POST_PATH}`,
      `POST ${POST_PATH}/unschedule`,
    ]);
    expect(sent[2]?.body.expectedVersion).toBe(4);
  });

  it('reads only once, and not at all without a pending schedule', async () => {
    const { submit, lines } = harness('draft', ({ line }) => {
      if (line.endsWith('/schedule')) return timedOut();
      return line.startsWith('GET') ? Response.json(opened('draft')) : undefined;
    });
    await submit(input('Hello', { when: { mode: 'draft' } }));
    expect(lines()).toEqual([]);
    await submit(input('Hello')).catch(() => undefined);
    await submit(input('Hello', { when: { mode: 'draft' } }));
    await submit(input('Hello', { when: { mode: 'draft' } }));
    expect(lines()).toEqual([
      `POST ${POST_PATH}/schedule`,
      `GET ${POST_PATH}`,
      `PATCH ${POST_PATH}`,
    ]);
  });
});

it('writes nothing for Keep as draft after a schedule was refused', async () => {
  const refusal = { error: { code: 'preflight_failed', message: '' } };
  const { submit, lines } = harness('draft', ({ line }) => {
    if (line.endsWith('/schedule')) return Response.json(refusal, { status: 422 });
    return line.startsWith('GET') ? Response.json(opened('draft')) : undefined;
  });
  await submit(input('Hello')).catch(() => undefined);
  await submit(input('Hello', { when: { mode: 'draft' } }));
  expect(lines()).toEqual([`POST ${POST_PATH}/schedule`, `GET ${POST_PATH}`]);
});

describe('saving tags', () => {
  const ADA = { id: 'tag_1', name: 'Ada', color: 'teal' };
  const LOVELACE = { id: 'tag_2', name: 'Lovelace', color: 'red' };
  const tagged = { tags: [ADA] };
  const TAGS_PATH = `PUT ${POST_PATH}/tags`;
  const tagsDown = ({ line }: Sent) =>
    line === TAGS_PATH
      ? Response.json({ error: { code: 'unavailable', message: '' } }, { status: 503 })
      : undefined;

  function newPost(stub: Stub) {
    const { client, sent } = stubbed(stub);
    return {
      submit: createSubmitter(client, 'ws_1'),
      lines: () => sent.map((call) => call.line),
    };
  }

  it('stops a new post before scheduling when they fail, and finishes it on the next save', async () => {
    let failing = true;
    const { submit, lines } = newPost((sent) => (failing ? tagsDown(sent) : undefined));
    const form = input('Hello', { tags: ['tag_1'] });
    const error = await submit(form).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ step: 'tags_unscheduled' });
    expect(lines()).toEqual(['POST /v1/workspaces/ws_1/posts', TAGS_PATH]);

    failing = false;
    await submit(form);
    expect(lines().slice(2)).toEqual([TAGS_PATH, `POST ${POST_PATH}/schedule`]);
  });

  it('says only the tags failed on a new draft', async () => {
    const { submit } = newPost(tagsDown);
    const form = input('Hello', { tags: ['tag_1'], when: { mode: 'draft' } });
    const error = await submit(form).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ step: 'tags' });
  });

  it('saves them first on a scheduled post, and leaves the schedule alone when they fail', async () => {
    const { submit, lines } = harness('scheduled', tagsDown, tagged);
    const form = input('Edited', { tags: ['tag_2'] });
    const error = await submit(form).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ step: 'tags_opened', unscheduled: false });
    expect(lines()).toEqual([TAGS_PATH]);
  });

  it('runs before the other steps of an opened post', async () => {
    const { submit, lines } = harness('scheduled', undefined, tagged);
    await submit(input('Edited', { tags: ['tag_2'] }));
    expect(lines()).toEqual([
      TAGS_PATH,
      `POST ${POST_PATH}/unschedule`,
      `PATCH ${POST_PATH}`,
      `POST ${POST_PATH}/schedule`,
    ]);
  });

  it('leaves tags alone that changed on the server but not in the form', async () => {
    const both = { ...opened('draft', 5), tags: [ADA, LOVELACE] };
    const { submit, lines } = harness(
      'draft',
      ({ line }) => (line.startsWith('PATCH') ? Response.json(both) : undefined),
      tagged,
    );
    await submit(input('Edited', { tags: ['tag_1'] }));
    expect(lines()).toEqual([`PATCH ${POST_PATH}`, `POST ${POST_PATH}/schedule`]);
  });

  it('sends a change once, whatever the next save does', async () => {
    const { submit, lines } = harness('draft', ({ line }) =>
      line.endsWith('/schedule')
        ? Response.json({ error: { code: 'unavailable', message: '' } }, { status: 503 })
        : undefined,
    );
    const form = input('Hello', { tags: ['tag_1'] });
    await submit(form).catch(() => undefined);
    await submit(form).catch(() => undefined);
    expect(lines().filter((line) => line === TAGS_PATH)).toHaveLength(1);
  });
});

describe('saving a new post', () => {
  it('keeps the single retry of a version conflict', async () => {
    let patches = 0;
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async (raw) => {
        const { method, url } = raw as Request;
        const path = new URL(url).pathname;
        if (method === 'POST' && path.endsWith('/posts')) {
          return Response.json(opened('draft', 1), { status: 201 });
        }
        if (method === 'PATCH') {
          patches += 1;
          return patches === 1 ? conflict() : Response.json(opened('draft', 7));
        }
        if (method === 'GET') return Response.json(opened('draft', 6));
        return Response.json({ error: { code: 'unavailable', message: '' } }, { status: 503 });
      },
    });
    const submit = createSubmitter(client, 'ws_1');
    const first = input('One', { when: { mode: 'draft' } });
    await submit(first);
    await submit({ ...first, content: { ...first.content, doc: EMPTY_DOC } });
    expect(patches).toBe(2);
  });
});

describe('a refused save of a draft made in this session', () => {
  const refusedWith = (code: string): Stub => {
    return ({ line }) =>
      line.startsWith('PATCH')
        ? Response.json({ error: { code, message: '' } }, { status: 409 })
        : undefined;
  };

  async function saveTwice(code: string) {
    const { client, sent } = stubbed(refusedWith(code));
    const submit = createSubmitter(client, 'ws_1');
    await submit(input('Hello', { when: { mode: 'draft' } }));
    const error = await submit(input('Edited', { when: { mode: 'draft' } })).catch(
      (caught: unknown) => caught,
    );
    return { error, lines: sent.map((call) => call.line) };
  }

  it('reads and resends only on a stale version', async () => {
    const { lines } = await saveTwice('version_conflict');
    expect(lines).toEqual([
      'POST /v1/workspaces/ws_1/posts',
      `PATCH ${POST_PATH}`,
      `GET ${POST_PATH}`,
      `PATCH ${POST_PATH}`,
    ]);
  });

  it.each(['not_editable', 'destination_live', 'conflict', 'idempotency_key_reused'])(
    'sends one PATCH and reads nothing on %s',
    async (code) => {
      const { error, lines } = await saveTwice(code);
      expect(lines).toEqual(['POST /v1/workspaces/ws_1/posts', `PATCH ${POST_PATH}`]);
      expect(error).toMatchObject({ step: 'update', cause: { code } });
    },
  );
});

it('names the channels of a refusal as the post that was sent lists them', async () => {
  const [mine] = opened('draft').destinations;
  const other = { ...mine, id: 'dest_b', accountId: 'acct_b' };
  const refusal = { code: 'preflight_failed', message: '' };
  let schedules = 0;
  const { client } = stubbed(({ line }) => {
    if (line.startsWith('GET') || line.startsWith('PATCH')) {
      return Response.json({ ...opened('draft', 6), destinations: [other, mine] });
    }
    if (!line.endsWith('/schedule')) return undefined;
    schedules += 1;
    return schedules === 1 ? conflict() : Response.json({ error: refusal }, { status: 422 });
  });
  const submit = createSubmitter(client, 'ws_1');
  await submit(input('Hello')).catch(() => undefined);
  const error = await submit(input('Hello')).catch((caught: unknown) => caught);
  expect(error).toMatchObject({
    step: 'schedule',
    destinations: [{ accountId: 'acct_b' }, { accountId: 'acct_a' }],
  });
});
