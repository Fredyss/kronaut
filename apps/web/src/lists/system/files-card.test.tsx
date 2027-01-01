// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../base/locale/context.ts';
import { FilesCard } from './files-card.tsx';
import type { SystemStatus } from './status.ts';

type Damaged = SystemStatus['storedFiles']['damaged'];

afterEach(cleanup);

function show(
  damaged: Damaged,
  look: SystemStatus['storedFiles']['look'] = 'ok',
  encryption: Pick<SystemStatus['storedFiles'], 'mediaKey' | 'encrypted'> &
    Partial<Pick<SystemStatus['storedFiles'], 'waitsFor'>> = { mediaKey: 1, encrypted: true },
): void {
  render(
    <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
      <FilesCard files={{ look, damaged, waitsFor: null, ...encryption }} />
    </LocaleContext.Provider>,
  );
}

const since = '2026-12-30T08:00:00.000Z';

describe('FilesCard', () => {
  it('says that no file is damaged', () => {
    show([]);
    expect(screen.getByText(/found no damaged or missing file/)).toBeDefined();
  });

  it('counts each kind, and says how its files come back', () => {
    show([
      { kind: 'original', files: 3, workspaces: 2, since },
      { kind: 'thumbnail', files: 1, workspaces: 1, since },
      { kind: 'logo', files: 2, workspaces: 1, since },
    ]);
    expect(screen.getByText('Images and videos')).toBeDefined();
    expect(screen.getByText('Damaged or missing: 3')).toBeDefined();
    expect(screen.getByText(/^In 2 workspaces, first found .*2026/)).toBeDefined();
    expect(screen.getAllByText(/^In 1 workspace, first found/)).toHaveLength(2);
    expect(screen.getByText(/Adding the same file to a post again/)).toBeDefined();
    expect(screen.getByText(/makes a thumbnail again/)).toBeDefined();
    expect(screen.getByText(/Upload the logo again/)).toBeDefined();
  });

  it.each([
    ['never', /hasn't read the stored files yet/],
    ['running', /is reading the stored files right now/],
    ['failed', /failed or is overdue/],
  ] as const)("doesn't call the files good when the look is %s", (look, text) => {
    show([], look);
    expect(screen.getByText(text)).toBeDefined();
    expect(screen.queryByText(/found no damaged or missing file/)).toBeNull();
  });

  it('says which key the files are under, and to keep a copy of it', () => {
    show([], 'ok', { mediaKey: 2, encrypted: true });
    expect(screen.getByText(/is encrypted with media key 2\./)).toBeDefined();
    expect(screen.getByText(/put a copy of the folder secrets/)).toBeDefined();
  });

  it('says that files still go to a new key, and where the reason is when that lasts', () => {
    show([], 'ok', { mediaKey: 2, encrypted: false });
    expect(screen.getByText(/Not every file is encrypted with media key 2 yet/)).toBeDefined();
    expect(screen.getByText(/at media_encrypt/)).toBeDefined();
    expect(screen.queryByText(/^Every file/)).toBeNull();
  });

  it.each([
    ['closed_workspace', /waits for the final deletion of a closed workspace/],
    ['missing_file', /waits for a missing file/],
    ['temporary_file', /waits for an upload or an export/],
    ['unread_workspace', /couldn't be read/],
  ] as const)('says what it waits for: %s', (waitsFor, text) => {
    show([], 'ok', { mediaKey: 2, encrypted: false, waitsFor });
    expect(screen.getByText(text)).toBeDefined();
  });

  it('says nothing about keys before the app has stored one', () => {
    show([], 'ok', { mediaKey: null, encrypted: false });
    expect(screen.queryByText(/media key/)).toBeNull();
  });

  it('shows what is damaged beside a failed look', () => {
    show([{ kind: 'logo', files: 2, workspaces: 1, since }], 'failed');
    expect(screen.getByText(/failed or is overdue/)).toBeDefined();
    expect(screen.getByText('Damaged or missing: 2')).toBeDefined();
  });
});
