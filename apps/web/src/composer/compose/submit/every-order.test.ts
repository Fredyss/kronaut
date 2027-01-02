import { expect, it } from 'vitest';
import type { ComposeWhen, ScheduleWhen } from './compose-input.ts';
import { formFingerprint } from './draft-body.ts';
import { createSubmitter } from './submit.ts';
import { type FakeServer, fakeServer, type Lost } from './testing/server.ts';
import { asPost, input } from './testing.ts';

const at = (scheduleLocal: string) =>
  ({ mode: 'instant', scheduleLocal, scheduleTz: 'Europe/Vienna' }) as const;
const MONDAY = at('2999-03-04T09:30');

const CHOICES: readonly ComposeWhen[] = [
  { mode: 'draft' },
  { mode: 'asap' },
  MONDAY,
  at('2999-03-05T09:30'),
];
const SAVES = CHOICES.flatMap((when) => ['Hello', 'Edited'].map((text) => ({ when, text })));
type Save = (typeof SAVES)[number];

const FATES: readonly Lost[] = ['committed', 'never arrived', 'behind the read', 'late'];
const LOSSES = (['schedule', 'unschedule', 'edit', 'reschedule'] as const).flatMap((step) =>
  FATES.map((fate) => ({ [step]: fate })),
);

const MODES = { asap: 'asap', queue: 'local_per_destination', instant: 'instant' } as const;

function expected({ when, text }: Save) {
  const content = { text: expect.stringContaining(text) };
  if (when.mode === 'draft') return { ...content, publishSummary: 'draft' };
  const { mode, ...time } = when as ScheduleWhen;
  return { ...content, ...time, publishSummary: 'scheduled', scheduleMode: MODES[mode] };
}

// The saves one after another until one succeeds, as the form closes then.
async function play(server: FakeServer, opened: boolean, steps: readonly [Save, object][]) {
  const fingerprint = formFingerprint(input('Hello'));
  const start = opened ? { post: asPost(structuredClone(server.post)), fingerprint } : undefined;
  const submit = createSubmitter(server.client, 'ws_1', start);
  for (const [save, lose] of steps) {
    Object.assign(server.lose, lose);
    const saved = await submit(input(save.text, { when: save.when })).catch(() => null);
    for (const step of Object.keys(lose)) delete server.lose[step as keyof typeof server.lose];
    if (saved !== null) return save;
  }
  return null;
}

function* orders(): Generator<readonly [Save, object][]> {
  for (const fate of FATES) {
    for (const second of SAVES) {
      for (const loss of [{}, ...LOSSES]) {
        for (const third of SAVES) {
          const first = { when: MONDAY, text: 'Hello' };
          yield [
            [first, { schedule: fate }],
            [second, loss],
            [third, {}],
            [third, {}],
          ];
        }
      }
    }
  }
}

const allCanceled = (destinations: readonly object[]) => ({
  publishSummary: 'canceled',
  destinations: destinations.map((destination) => ({ ...destination, state: 'canceled' })),
});
const CANCELED = { id: 'dest_b', accountId: 'acct_b', variant: null, state: 'canceled' };

it.each([
  ['a new post', false, []],
  ['an opened draft', true, []],
  ['an opened draft with a canceled channel', true, [CANCELED]],
  ['an opened post that is canceled everywhere', true, null],
])('a save of %s never claims what the server does not hold', async (_, opened, canceled) => {
  let saved = 0;
  for (const steps of orders()) {
    const server = fakeServer();
    if (opened) server.post.text = 'Hello';
    const { destinations } = server.post;
    Object.assign(
      server.post,
      canceled === null
        ? allCanceled(destinations)
        : { destinations: [...destinations, ...canceled] },
    );
    const done = await play(server, opened, steps);
    server.arrive();
    if (done === null) continue;
    saved += 1;
    expect(server.post, JSON.stringify(steps)).toMatchObject(expected(done));
  }
  expect(saved).toBeGreaterThan(1000);
});
