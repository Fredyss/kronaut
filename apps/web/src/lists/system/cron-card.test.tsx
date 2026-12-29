// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../base/locale/context.ts';
import { CronCard } from './cron-card.tsx';

afterEach(cleanup);

function show(finishedAt: string): void {
  const startedAt = '2026-12-29T05:37:00.000Z';
  const run = { task: 'analytics_pull', startedAt, finishedAt, outcome: 'ok' as const };
  render(
    <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
      <CronCard cron={[{ ...run, detail: null, stale: false }]} />
    </LocaleContext.Provider>,
  );
}

describe('CronCard', () => {
  it.each([
    ['2026-12-29T05:37:00.000Z', 'Took 0 ms'],
    ['2026-12-29T05:37:00.340Z', 'Took 340 ms'],
    ['2026-12-29T05:37:02.000Z', 'Took 2 sec'],
  ])('says how long a job finished at %s took', (finishedAt, text) => {
    show(finishedAt);
    expect(screen.getByText(text)).toBeDefined();
  });
});
