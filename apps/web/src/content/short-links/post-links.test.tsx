// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../base/locale/context.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as postText } from '../../i18n/post.ts';
import { LinkList } from './post-links.tsx';
import type { DestinationLinks } from './queries.ts';

afterEach(cleanup);

const LINKS: DestinationLinks = {
  destinationId: 'dst_1',
  channelId: 'acct_1',
  shorten: true,
  links: [
    { longUrl: 'https://example.com/a', shortUrl: 'https://dub.sh/a', state: 'ready', error: null },
    { longUrl: 'https://example.com/b', shortUrl: null, state: 'pending', error: null },
    { longUrl: 'https://example.com/c', shortUrl: null, state: 'failed', error: 'timed_out' },
  ],
};

const iso = (value: string) => value;

function English({ children }: { readonly children: ReactNode }) {
  return (
    <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
      {children}
    </LocaleContext.Provider>
  );
}

describe('LinkList', () => {
  it('shows each long link with its short link, the pending note or the reason', () => {
    render(<LinkList destination={LINKS} format={iso} />);
    expect(screen.getByText('https://example.com/a')).toBeDefined();
    const short = screen.getByRole('link', { name: 'https://dub.sh/a' });
    expect(short.getAttribute('href')).toBe('https://dub.sh/a');
    expect(screen.getByText(postText.post_short_link_pending())).toBeDefined();
    expect(screen.getByText(postText.post_short_link_failed({ kind: 'timed_out' }))).toBeDefined();
  });

  it('shows nothing for a destination that is not shortened', () => {
    const { container } = render(
      <LinkList destination={{ ...LINKS, shorten: false }} format={iso} />,
    );
    expect(container.childElementCount).toBe(0);
    render(<LinkList destination={undefined} format={iso} />);
    expect(screen.queryByText(postText.post_short_links_title())).toBeNull();
  });

  it('shows the total with when it was read, for its own channel only', () => {
    const row = { destinationId: 'dst_1', longUrl: 'https://example.com/a', shortUrl: 'x' };
    const read = { ...row, clicks: 1234, readAt: '2026-12-23T10:00:00Z' };
    const { rerender } = render(<LinkList destination={LINKS} clicks={[read]} format={iso} />, {
      wrapper: English,
    });
    expect(screen.getByText(/^1,234 clicks$/)).toBeDefined();
    expect(screen.getByText(m.analytics_as_of({ when: read.readAt }))).toBeDefined();
    rerender(
      <LinkList destination={LINKS} clicks={[{ ...read, destinationId: 'dst_2' }]} format={iso} />,
    );
    expect(screen.queryByText(/clicks/)).toBeNull();
    rerender(
      <LinkList
        destination={LINKS}
        clicks={[{ ...row, clicks: null, readAt: null }]}
        format={iso}
      />,
    );
    expect(screen.getByText(postText.short_link_clicks_unread())).toBeDefined();
  });
});
