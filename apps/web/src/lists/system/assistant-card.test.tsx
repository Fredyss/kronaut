// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../base/locale/context.ts';
import { AssistantCard } from './assistant-card.tsx';

afterEach(cleanup);

type Level = ComponentProps<typeof AssistantCard>['assistant']['level'];

function show(level: Level, spentUsdMicros: number, capUsdMicros: number | null = 20_000_000) {
  const assistant = { model: 'claude-test', month: '2026-12', spentUsdMicros, capUsdMicros, level };
  render(
    <LocaleContext value={{ locale: 'en', choose: () => {} }}>
      <AssistantCard assistant={assistant} />
    </LocaleContext>,
  );
}

describe('built-in assistant card', () => {
  it("shows the model and the month's spending against the cap", () => {
    show('ok', 3_126_000);
    expect(screen.getByText('claude-test')).toBeDefined();
    expect(screen.getByText('Spent in December 2026: $3.13 of $20.00')).toBeDefined();
    expect(screen.getByText('OK')).toBeDefined();
  });

  it.each([
    ['near', 'Over 80% of the cap used'],
    ['reached', 'Cap reached'],
  ] as const)('says how close the cap is: %s', (level, text) => {
    show(level, 19_000_000);
    expect(screen.getByText(text)).toBeDefined();
    expect(screen.queryByText('OK')).toBeNull();
  });

  it('warns when there is no cap', () => {
    show('no_cap', 1_500_000, null);
    expect(screen.getByText('Spent in December 2026: $1.50')).toBeDefined();
    expect(screen.getByText('No spending cap')).toBeDefined();
  });
});
