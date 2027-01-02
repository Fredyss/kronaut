import { m as calendarText } from '../../../i18n/calendar.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { statusLabel } from '../../../records/channels/status-label.ts';
import { destinationLabel, stateLabel } from '../../../records/posts/destinations.ts';
import type { Entry, EntryDestination } from './entries.ts';

type State = EntryDestination['state'];

export type Tone = 'failed' | 'waiting' | 'approved' | 'quiet';

export type Channels = ReadonlyMap<string, Channel>;

export interface EntryState {
  readonly tone: Tone;
  readonly word: string;
  readonly label: string;
  readonly obvious: boolean;
}

const NEEDS_PERSON: ReadonlySet<State> = new Set(['awaiting_manual', 'unconfirmed']);

const BY_URGENCY: readonly State[] = [
  'failed',
  'blocked',
  'unconfirmed',
  'awaiting_manual',
  'draft',
  'publishing',
  'verifying',
  'retry_wait',
  'scheduled',
  'published',
  'canceled',
];

// Only what a person has to look at: a cover they stopped themselves has no mark.
const COVER_MARKS: Readonly<Record<string, (() => string) | undefined>> = {
  not_set: calendarText.calendar_cover_not_set,
  unclear: calendarText.calendar_cover_unclear,
};

function toneOf(state: State): Tone {
  if (state === 'failed' || state === 'blocked') return 'failed';
  if (NEEDS_PERSON.has(state)) return 'waiting';
  return state === 'scheduled' || state === 'published' ? 'approved' : 'quiet';
}

function said(tone: Tone, label: string, obvious = false): EntryState {
  return { tone, word: label, label, obvious };
}

export function askLabel({ state }: NonNullable<Entry['post']['approvalRequest']>): string {
  return state === 'open'
    ? calendarText.calendar_waiting_approval()
    : calendarText.calendar_approved_unscheduled();
}

function stateOf(
  destination: EntryDestination,
  post: Entry['post'],
  channels: Channels,
): EntryState {
  const { state, accountId } = destination;
  if (state === 'draft' && post.approvalRequest != null) {
    const label = askLabel(post.approvalRequest);
    const open = post.approvalRequest.state === 'open';
    return { ...said('waiting', label), word: open ? calendarText.calendar_waiting() : label };
  }
  const channel = state === 'scheduled' ? channels.get(accountId) : undefined;
  if (channel !== undefined && channel.status !== 'active') {
    return said('waiting', statusLabel(channel.status));
  }
  const tone = toneOf(state);
  // The video can be live while the rest of the post is canceled, waits or goes on.
  const coverMark = COVER_MARKS[destination.coverResult?.state ?? ''];
  if (coverMark !== undefined && tone !== 'failed' && tone !== 'waiting') {
    return said('waiting', coverMark());
  }
  const obvious = state === 'scheduled' && destination.publishedAt === null;
  return said(tone, destinationLabel(destination), obvious);
}

export interface DestinationState {
  readonly destination: EntryDestination;
  readonly state: EntryState;
}

export function destinationStates(entry: Entry, channels: Channels): readonly DestinationState[] {
  return entry.destinations.map((destination) => ({
    destination,
    state: stateOf(destination, entry.post, channels),
  }));
}

const TONES: readonly Tone[] = ['failed', 'waiting', 'quiet', 'approved'];

function urgency({ destination, state }: DestinationState): number {
  const dropped = destination.state === 'canceled' && state.tone === 'quiet';
  const quietly = dropped ? TONES.length : TONES.indexOf(state.tone);
  return quietly * BY_URGENCY.length + BY_URGENCY.indexOf(destination.state);
}

export function mostUrgent(states: readonly DestinationState[]): EntryState {
  const [first] = [...states].sort((a, b) => urgency(a) - urgency(b));
  return first?.state ?? said('quiet', stateLabel('draft'));
}
