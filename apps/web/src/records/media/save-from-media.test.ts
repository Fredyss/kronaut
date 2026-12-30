// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"disableIframePageLoading":true}}
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveFromMedia } from './save-from-media.ts';

const FILE = 'https://media.example.test/m/abc?exp=1&name=a.mp4&sig=x';

const frame = () => document.querySelector('iframe');

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', async () => new Response());
});

afterEach(() => {
  frame()?.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('opens the link in a hidden frame, which goes once the download has long begun', async () => {
  const say = vi.fn();
  await saveFromMedia(FILE, say);
  expect(frame()).toMatchObject({ src: FILE, hidden: true });
  expect(frame()?.getAttribute('sandbox')).toBe('allow-downloads');
  vi.advanceTimersByTime(60_000);
  expect(frame()).not.toBeNull();
  vi.advanceTimersByTime(4 * 60_000);
  expect(frame()).toBeNull();
  expect(say).not.toHaveBeenCalled();
});

it('fails when a page comes in place of the file', async () => {
  const say = vi.fn();
  await saveFromMedia(FILE, say);
  frame()?.dispatchEvent(new Event('load'));
  expect(say.mock.calls).toEqual([['failed']]);
  expect(frame()).toBeNull();
});

it('fails when the media address cannot be reached, without opening the link', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
  const say = vi.fn();
  await saveFromMedia(FILE, say);
  expect(say.mock.calls).toEqual([['failed']]);
  expect(frame()).toBeNull();
});

describe('while no answer comes', () => {
  let answer: (response: Response) => void;
  let lose: (reason: Error) => void;

  beforeEach(() => {
    vi.stubGlobal('fetch', () => {
      return new Promise((resolve, reject) => {
        answer = resolve;
        lose = reject;
      });
    });
  });

  async function waitedTenSeconds() {
    const say = vi.fn();
    let done = false;
    void saveFromMedia(FILE, say).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(9_999);
    expect(done).toBe(false);
    expect(frame()).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
    return say;
  }

  it('opens the link after 10 seconds and says that it is slow', async () => {
    const say = await waitedTenSeconds();
    expect(frame()).toMatchObject({ src: FILE, hidden: true });
    answer(new Response());
    await vi.advanceTimersByTimeAsync(0);
    expect(frame()).not.toBeNull();
    expect(say.mock.calls).toEqual([['slow']]);
  });

  it('fails when the connection is lost after that', async () => {
    const say = await waitedTenSeconds();
    lose(new TypeError('Failed to fetch'));
    await vi.advanceTimersByTimeAsync(0);
    expect(frame()).toBeNull();
    expect(say.mock.calls).toEqual([['slow'], ['failed']]);
  });

  it('fails once when a page came in place of the file and the connection is lost too', async () => {
    const say = await waitedTenSeconds();
    frame()?.dispatchEvent(new Event('load'));
    lose(new TypeError('Failed to fetch'));
    await vi.advanceTimersByTimeAsync(0);
    expect(say.mock.calls).toEqual([['slow'], ['failed']]);
  });
});

it('gives up only after the longest wait of a busy media server', async () => {
  const limit = vi.spyOn(AbortSignal, 'timeout');
  await saveFromMedia(FILE, vi.fn());
  expect(limit).toHaveBeenCalledWith(60_000);
});
