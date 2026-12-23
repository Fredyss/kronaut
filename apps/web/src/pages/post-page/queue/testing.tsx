import { screen, waitFor } from '@testing-library/react';
import { expect } from 'vitest';
import { listed, openPage, type PageCall, requestOf, WS, waitingPost } from '../testing.tsx';

export const FIRST = waitingPost('post_1', 'Doors at ten');
export const SECOND = waitingPost('post_2', 'Six kilometres');

interface Scenario {
  readonly posts?: readonly ReturnType<typeof waitingPost>[];
  readonly request?: object;
  readonly truncated?: boolean;
  readonly zone?: string;
  answer?(call: PageCall): unknown;
}

const SLOT = { local: '2099-01-02T10:30:00', tz: 'Europe/Bratislava' };

export const BOUND = {
  destinations: [
    {
      destinationId: 'dest_1',
      scheduleBound: true,
      shownLocal: SLOT.local,
      shownTz: SLOT.tz,
      toleranceMin: 0,
      needsConsent: false,
    },
  ],
};

const SCHEDULED = {
  publishSummary: 'scheduled',
  scheduleMode: 'instant',
  scheduleLocal: SLOT.local,
  scheduleTz: SLOT.tz,
};

function decidedState(body: unknown): string {
  return (body as { decision: string }).decision === 'approve' ? 'approved' : 'rejected';
}

// The server's side: a decided post leaves the waiting list and its request closes; scheduling is a step of its own.
export function mountQueue(scenario: Scenario = {}) {
  const { posts = [FIRST, SECOND], request = {}, truncated = false, zone, answer } = scenario;
  const states = new Map<string, string>();
  const scheduled = new Set<string>();
  const requestFor = (id: string) => requestOf(id, { state: states.get(id) ?? 'open', ...request });
  const postFor = (post: (typeof posts)[number]) => {
    const { state } = requestFor(post.id);
    return {
      ...post,
      publishSummary: state === 'open' ? 'in_review' : 'draft',
      approval: { ...post.approval, state },
      ...(scheduled.has(post.id)
        ? {
            ...SCHEDULED,
            destinations: post.destinations.map((d) => ({ ...d, state: 'scheduled' })),
          }
        : {}),
    };
  };
  return openPage('/posts/post_1', (call) => {
    const special = answer?.(call);
    if (special !== undefined) return { [call.path]: special };
    const target = posts.find(({ id }) => call.path.includes(id));
    if (target !== undefined && call.path.endsWith('/decisions')) {
      states.set(target.id, decidedState(call.body));
      return { [call.path]: requestFor(target.id) };
    }
    if (target !== undefined && call.path.endsWith('/schedule')) {
      scheduled.add(target.id);
      return { [call.path]: postFor(target) };
    }
    const waiting = posts.filter((post) => postFor(post).publishSummary === 'in_review');
    return {
      [`${WS}/posts`]: {
        items: waiting.map((post, index) => ({
          ...listed(post, `2027-01-0${index + 1}T10:00:00`),
          ...(zone === undefined ? {} : { scheduleTz: zone }),
        })),
        truncated,
      },
      ...Object.fromEntries(
        posts.flatMap((post) => [
          [`${WS}/posts/${post.id}`, postFor(post)],
          [`${WS}/posts/${post.id}/approval-requests`, { items: [requestFor(post.id)] }],
        ]),
      ),
    };
  });
}

export const button = (name: string) => screen.findByRole<HTMLButtonElement>('button', { name });

export async function pressable(name: string): Promise<HTMLButtonElement> {
  const found = await button(name);
  await waitFor(() => expect(found.disabled).toBe(false), { timeout: 2000 });
  return found;
}

export const pathOf = ({ router }: ReturnType<typeof mountQueue>) => router.state.location.pathname;
