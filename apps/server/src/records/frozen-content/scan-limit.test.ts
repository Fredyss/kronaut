import { describe, expect, it } from 'vitest';
import { type RequestTexts, SCAN_LIMIT, withinScanLimit } from './scan-limit.ts';
import { reviewerWarnings } from './warnings.ts';

interface Channel {
  readonly content?: string[];
  readonly settings?: string[];
}

function request(...channels: Channel[]): RequestTexts {
  return {
    readable: true,
    complete: true,
    settingsSkipped: false,
    channels: channels.map(({ content = [], settings = [] }) => ({
      content,
      settings,
      hasSettings: settings.length > 0,
    })),
  };
}

function limited(requests: Record<string, RequestTexts>, limit: number) {
  return Object.fromEntries(withinScanLimit(new Map(Object.entries(requests)), limit));
}

describe('withinScanLimit', () => {
  it('leaves requests that fit as they are', () => {
    const requests = { a: request({ content: ['12345'] }), b: request({ settings: ['12345'] }) };
    expect(limited(requests, 10)).toEqual(requests);
  });

  it('counts a copy of a text as a tenth of it', () => {
    const text = 'x'.repeat(10);
    const requests = { a: request({ content: [text] }, { content: [text] }) };
    expect(limited(requests, 11)).toEqual(requests);
    expect(limited(requests, 10).a?.complete).toBe(false);
  });

  it('charges the full price for the copy of a text that did not fit', () => {
    const text = 'x'.repeat(11);
    const { a } = limited({ a: request({ content: [text] }, { content: [text] }) }, 10);
    expect(a?.channels.map(({ content }) => content)).toEqual([[], []]);
  });

  it('charges the full price for a text in the settings and in the post', () => {
    const { a } = limited({ a: request({ content: ['12345'], settings: ['12345'] }) }, 9);
    expect(a).toMatchObject({ channels: [{ content: [], settings: ['12345'] }] });
  });

  it('stops at a text repeated through a whole thread on many channels', () => {
    const channel = { content: Array.from({ length: 25 }, () => 'x'.repeat(10_000)) };
    const posts = Array.from({ length: 100 }, (_, post) => {
      return [String(post), request(...Array.from({ length: 10 }, () => channel))] as const;
    });
    const read = withinScanLimit(new Map(posts));
    expect([...read.values()].some(({ complete }) => complete)).toBe(false);
  });

  it('skips a whole text that does not fit, keeps the ones that do, and says so', () => {
    const { a } = limited({ a: request({ content: ['123', 'https://evil.com', '45'] }) }, 5);
    expect(a).toMatchObject({
      readable: true,
      complete: false,
      settingsSkipped: false,
      channels: [{ content: ['123', '45'] }],
    });
  });

  it('takes the settings of every channel before any post text', () => {
    const { a } = limited(
      { a: request({ content: ['12345'], settings: ['a'] }, { settings: ['bcd'] }) },
      5,
    );
    expect(a).toMatchObject({
      complete: false,
      settingsSkipped: false,
      channels: [{ content: [], settings: ['a'] }, { settings: ['bcd'] }],
    });
  });

  it('gives a request that comes first what the smaller ones leave', () => {
    const { large } = limited(
      { large: request({ content: ['1234567'] }), a: request({ content: ['123'] }) },
      10,
    );
    expect(large?.complete).toBe(true);
  });

  it('passes on the share of a request whose only text did not fit', () => {
    const { a, b } = limited(
      { a: request({ content: ['123456'] }), b: request({ content: ['1234567'] }) },
      10,
    );
    expect([a?.complete, b?.complete]).toEqual([false, true]);
  });

  it.each([
    [17, 60_000, 16],
    [100, 10_100, 99],
  ])('reads what fits of %i posts of %i characters', (posts, length, fitting) => {
    const requests = Array.from({ length: posts }, (_, post) => {
      return [String(post), request({ content: [`${post}`.padEnd(length, 'a')] })] as const;
    });
    const read = [...withinScanLimit(new Map(requests)).values()];
    expect(read.filter(({ complete }) => complete)).toHaveLength(fitting);
  });

  it('gives two huge requests the same share', () => {
    const huge = () => request({ content: ['12345', '67890'] });
    const { a, b } = limited({ a: huge(), b: huge() }, 10);
    expect([a, b]).toMatchObject([
      { channels: [{ content: ['12345'] }] },
      { channels: [{ content: ['12345'] }] },
    ]);
  });

  it('gives a huge request only what the small ones leave', () => {
    const { huge, ...small } = limited(
      { huge: request({ content: ['x'.repeat(100), 'y'] }), a: request({ content: ['123'] }) },
      10,
    );
    expect(small.a?.complete).toBe(true);
    expect(huge).toMatchObject({ complete: false, channels: [{ content: ['y'] }] });
  });

  it('never calls a request complete that could not be read', () => {
    const unread = { ...request({ content: ['1'] }), readable: false, complete: false };
    expect(limited({ a: unread }, 5).a?.complete).toBe(false);
  });

  it('reads a full review link of long posts whose signatures differ by channel', () => {
    const posts = Array.from({ length: 100 }, (_, post) => {
      const channels = Array.from({ length: 5 }, (_unused, channel) => ({
        content: [`${post} ${'a'.repeat(1900)} ${channel}`],
      }));
      return [String(post), request(...channels)] as const;
    });
    const read = withinScanLimit(new Map(posts), SCAN_LIMIT);
    expect([...read.values()].every(({ complete }) => complete)).toBe(true);
  });
});

describe('reviewerWarnings', () => {
  it('points at the settings when they were too long to check', () => {
    const { a } = limited({ a: request({ settings: ['123456'] }) }, 5);
    expect(a && reviewerWarnings(a)).toMatchObject({ complete: false, settings: true, links: [] });
  });

  it('says nothing about settings when only post text was too long', () => {
    const { a } = limited({ a: request({ content: ['123456'] }) }, 5);
    expect(a && reviewerWarnings(a)).toMatchObject({ complete: false, settings: false });
  });
});
