import { createApiClient } from '@kronaut/sdk';
import { opened } from '../testing.ts';

type Body = Record<string, unknown>;
type Step = 'create' | 'edit' | 'schedule' | 'request' | 'unschedule' | 'reschedule';

// What became of a write whose answer never came. One that is 'behind the read' is carried out right after the next
// read, a late one when the test calls arrive(). One that had 'no turn' is told to come again in a second.
export type Lost = 'committed' | 'never arrived' | 'behind the read' | 'late' | 'no turn';

const SCHEDULE_MODES: Record<string, string> = {
  asap: 'asap',
  queue: 'local_per_destination',
  instant: 'instant',
};

function newPost() {
  const unscheduled = { scheduleMode: 'unscheduled', scheduleLocal: '', scheduleTz: '' };
  const approval = null as { readonly postVersion: number } | null;
  const post = { ...opened('draft', 1), ...unscheduled, approval, text: '' };
  const items = () => (post.text.startsWith('[') ? JSON.parse(post.text) : post.text);
  return Object.defineProperty(post, 'items', { enumerable: true, get: items });
}

type FakePost = ReturnType<typeof newPost>;

function enter(post: FakePost, publishSummary: string, when: Body = {}): void {
  const { mode, repeat, scheduleLocal = '', scheduleTz = '' } = when;
  const state = publishSummary === 'scheduled' ? 'scheduled' : 'draft';
  const scheduleMode = SCHEDULE_MODES[String(mode)] ?? 'unscheduled';
  const destinations = post.destinations.map((d) => (d.state === 'canceled' ? d : { ...d, state }));
  const seriesId = repeat === undefined ? post.seriesId : 'series_1';
  const changes = { publishSummary, scheduleMode, scheduleLocal, scheduleTz };
  Object.assign(post, { ...changes, destinations, seriesId });
}

function requested({ schedule, repeat }: Body): Body {
  return schedule === undefined ? {} : { ...(schedule as Body), mode: 'instant', repeat };
}

const NEEDS: Partial<Record<Step, string>> = {
  schedule: 'draft',
  request: 'draft',
  unschedule: 'scheduled',
  reschedule: 'scheduled',
};

function refusalOf(post: FakePost, step: Step, body: Body): string | null {
  if (step === 'create') return null;
  if (body.expectedVersion !== post.version) return 'version_conflict';
  if (step === 'edit') return post.publishSummary === 'scheduled' ? 'not_editable' : null;
  if (body.repeat !== undefined && post.seriesId !== null) return 'conflict';
  return NEEDS[step] === post.publishSummary ? null : 'conflict';
}

// An edit that names the channels brings back a canceled one that it names, and drops any other.
function write(post: FakePost, { items, destinations }: Body): void {
  if (items !== undefined) post.text = JSON.stringify(items);
  if (destinations === undefined) return;
  const named = new Set((destinations as { accountId: string }[]).map((d) => d.accountId));
  post.destinations = post.destinations
    .filter(({ accountId, state }) => state !== 'canceled' || named.has(accountId))
    .map((d) => (d.state === 'canceled' ? { ...d, state: 'draft' } : d));
}

function perform(post: FakePost, step: Step, body: Body): void {
  if (step === 'create' || step === 'edit') write(post, body);
  if (step === 'create') return;
  post.version += step === 'reschedule' ? 2 : 1;
  if (step === 'schedule') enter(post, 'scheduled', body);
  else if (step === 'reschedule') enter(post, 'scheduled', { ...body, mode: 'instant' });
  else if (step === 'request') {
    enter(post, 'in_review', requested(body));
    post.approval = { postVersion: post.version };
  } else enter(post, 'draft');
}

const refused = (code: string, status: number, headers = {}) =>
  Response.json({ error: { code, message: '' } }, { status, headers });

// A name is the code of a 409.
const refusal = (reason: number | string) =>
  typeof reason === 'number' ? refused('refused', reason) : refused(reason, 409);

const unanswered = (lost: Lost) =>
  refused('unavailable', 503, lost === 'no turn' ? { 'Retry-After': '1' } : {});

function take<K extends string, V>(from: Partial<Record<K, V>>, key: K): V | undefined {
  const value = from[key];
  delete from[key];
  return value;
}

function stepOf(request: Request): Step | 'read' | 'tags' {
  if (request.method === 'GET') return 'read';
  if (request.method === 'PATCH') return 'edit';
  const last = new URL(request.url).pathname.split('/').at(-1);
  if (last === 'posts') return 'create';
  return last === 'approval-requests' ? 'request' : (last as Step | 'tags');
}

// The server keeps the answer to a key in a column that sorts the names, the shortest first.
function replayed(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(replayed);
  if (typeof value !== 'object' || value === null) return value;
  const entries = Object.entries(value);
  entries.sort(([a], [b]) => a.length - b.length || (a < b ? -1 : 1));
  return Object.fromEntries(entries.map(([name, item]) => [name, replayed(item)]));
}

// One post that changes as the server changes it: a version for each write, a refusal for each state that doesn't
// allow it, and the first answer again for a key that was already used.
export function fakeServer() {
  const post = newPost();
  const steps: string[] = [];
  const lose: Partial<Record<Step | 'tags', Lost>> = {};
  const refuse: Partial<Record<Step | 'read' | 'tags', number | string>> = {};
  const answers = new Map<string | null, FakePost>();
  const waiting: Partial<Record<Lost, (() => void)[]>> = { 'behind the read': [], late: [] };
  const land = (fate: Lost) => {
    for (const run of waiting[fate]?.splice(0) ?? []) run();
  };
  const read = () => {
    const body = structuredClone(post);
    land('behind the read');
    return Response.json(body);
  };
  const answer = (step: Step, body: Body, key: string | null): Response => {
    const known = answers.get(key);
    if (known !== undefined) return Response.json(replayed(known));
    const code = refusalOf(post, step, body);
    if (code !== null) return refused(code, 409);
    perform(post, step, body);
    answers.set(key, structuredClone(post));
    return Response.json(post);
  };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (raw) => {
      const request = raw as Request;
      const step = stepOf(request);
      steps.push(step);
      const reason = take(refuse, step);
      if (reason !== undefined) return refusal(reason);
      if (step === 'read') return read();
      const body = (await request.json()) as Body;
      const key = request.headers.get('Idempotency-Key');
      const lost = take(lose, step);
      if (step === 'tags') return lost ? refused('unavailable', 503) : Response.json({ tags: [] });
      const run = () => answer(step, body, key);
      if (lost === undefined) return run();
      if (lost === 'committed') run();
      waiting[lost]?.push(run);
      return unanswered(lost);
    },
  });
  const arrive = () => {
    land('behind the read');
    land('late');
  };
  return { client, post, steps, lose, refuse, arrive };
}

export type FakeServer = ReturnType<typeof fakeServer>;
