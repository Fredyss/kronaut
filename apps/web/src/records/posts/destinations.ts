import { m } from '../../base/locale/i18n.ts';
import type { Destination } from './queries.ts';

export function stateLabel(state: Destination['state']): string {
  switch (state) {
    case 'draft':
      return m.destination_state_draft();
    case 'scheduled':
      return m.destination_state_scheduled();
    case 'publishing':
      return m.destination_state_publishing();
    case 'retry_wait':
      return m.destination_state_retry_wait();
    case 'verifying':
      return m.destination_state_verifying();
    case 'published':
      return m.destination_state_published();
    case 'unconfirmed':
      return m.destination_state_unconfirmed();
    case 'failed':
      return m.destination_state_failed();
    case 'blocked':
      return m.destination_state_blocked();
    case 'awaiting_manual':
      return m.destination_state_awaiting_manual();
    case 'canceled':
      return m.destination_state_canceled();
  }
}

export function destinationLabel(destination: Pick<Destination, 'state' | 'nextPartAt'>): string {
  return destination.nextPartAt == null
    ? stateLabel(destination.state)
    : m.destination_state_part_waiting();
}

export function httpsUrl(value: string | null): string | null {
  if (value === null || !URL.canParse(value)) return null;
  return new URL(value).protocol === 'https:' ? value : null;
}
