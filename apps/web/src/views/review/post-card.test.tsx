// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../base/locale/context.ts';
import { DestinationView } from './post-card.tsx';
import type { ReviewDestination } from './reviewer-queries.ts';

afterEach(cleanup);

function item(role: 'main' | 'thread' | 'comment', text: string, delayMinutes: number | null) {
  const paragraph = { type: 'paragraph', content: [{ type: 'text', text }] };
  return { role, doc: { type: 'doc', content: [paragraph] }, media: [], delayMinutes };
}

describe('what a reviewer sees of a post', () => {
  it('names the delay beside each part that waits, and only there', () => {
    const destination: ReviewDestination = {
      id: 'dst_1',
      channelName: 'Bakery',
      network: 'bluesky',
      publishType: 'post',
      state: 'draft',
      scheduledAt: null,
      items: [
        item('main', 'Sale', null),
        item('thread', 'At once', null),
        item('comment', 'L', 90),
      ],
    };
    render(
      <LocaleContext value={{ locale: 'en', choose: () => undefined }}>
        <DestinationView outsideApproval={false} destination={destination} />
      </LocaleContext>,
    );
    const [delay, ...others] = screen.getAllByText(/after the part before$/);
    expect(others).toEqual([]);
    expect(delay?.textContent?.replace(/\s/g, ' ')).toBe('1 hr 30 min after the part before');
    expect(delay?.parentElement?.textContent).toContain('First comment');
  });
});
