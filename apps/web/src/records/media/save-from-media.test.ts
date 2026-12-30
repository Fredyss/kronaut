// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"disableIframePageLoading":true}}
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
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
});

it('opens the link in a hidden frame, which goes once the download has long begun', async () => {
  const onFailed = vi.fn();
  await saveFromMedia(FILE, onFailed);
  expect(frame()).toMatchObject({ src: FILE, hidden: true });
  expect(frame()?.getAttribute('sandbox')).toBe('allow-downloads');
  vi.advanceTimersByTime(60_000);
  expect(frame()).not.toBeNull();
  vi.advanceTimersByTime(4 * 60_000);
  expect(frame()).toBeNull();
  expect(onFailed).not.toHaveBeenCalled();
});

it('fails when a page comes in place of the file', async () => {
  const onFailed = vi.fn();
  await saveFromMedia(FILE, onFailed);
  frame()?.dispatchEvent(new Event('load'));
  expect(onFailed).toHaveBeenCalledOnce();
  expect(frame()).toBeNull();
});

it('fails when the media address cannot be reached, without opening the link', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
  const onFailed = vi.fn();
  await saveFromMedia(FILE, onFailed);
  expect(onFailed).toHaveBeenCalledOnce();
  expect(frame()).toBeNull();
});
