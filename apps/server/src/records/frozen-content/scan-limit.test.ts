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

  it('counts a text that several channels share once', () => {
    const requests = { a: request({ content: ['12345'] }, { content: ['12345'] }) };
    expect(limited(requests, 5)).toEqual(requests);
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
