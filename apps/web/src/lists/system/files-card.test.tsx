// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../base/locale/context.ts';
import { FilesCard } from './files-card.tsx';
import type { SystemStatus } from './status.ts';

type Damaged = SystemStatus['storedFiles']['damaged'];

afterEach(cleanup);

function show(damaged: Damaged, look: SystemStatus['storedFiles']['look'] = 'ok'): void {
  render(
    <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
      <FilesCard files={{ look, damaged }} />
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

  it('shows what is damaged beside a failed look', () => {
    show([{ kind: 'logo', files: 2, workspaces: 1, since }], 'failed');
    expect(screen.getByText(/failed or is overdue/)).toBeDefined();
    expect(screen.getByText('Damaged or missing: 2')).toBeDefined();
  });
});
