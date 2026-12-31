// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { saveFile } from './save-file.ts';

afterEach(() => vi.restoreAllMocks());

function followed(url: string) {
  const links: Pick<HTMLAnchorElement, 'href' | 'target' | 'rel'>[] = [];
  const downloads: boolean[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    links.push({ href: this.href, target: this.target, rel: this.rel });
    downloads.push(this.hasAttribute('download'));
  });
  saveFile(url);
  expect(document.querySelector('a')).toBeNull();
  return { ...links[0], download: downloads[0] };
}

it('saves a file of the app itself in place', () => {
  const url = new URL('/v1/exports/1/file', location.href).href;
  expect(followed(url)).toEqual({ href: url, target: '', rel: '', download: true });
});

it('opens a file on another origin beside the app, so an error page never replaces it', () => {
  const url = 'https://media.example.test/m/abc?exp=1&name=a.mp4&sig=x';
  expect(followed(url)).toEqual({ href: url, target: '_blank', rel: 'noopener', download: false });
});
