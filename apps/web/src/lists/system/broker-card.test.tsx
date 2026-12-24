// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BrokerCard } from './broker-card.tsx';

afterEach(cleanup);

const COMMAND = /docker compose logs broker/;

describe('BrokerCard', () => {
  it('says nothing is wrong while the broker answers', () => {
    render(<BrokerCard broker="ok" />);
    expect(screen.getByText('OK')).toBeTruthy();
    expect(screen.queryByText(COMMAND)).toBeNull();
  });

  it.each([
    ['unreachable', 'Not reachable'],
    ['not_answering', 'Not answering'],
  ] as const)('says what is wrong and where to look when it is %s', (broker, badge) => {
    render(<BrokerCard broker={broker} />);
    expect(screen.getByText(badge)).toBeTruthy();
    expect(screen.getByText(COMMAND)).toBeTruthy();
  });
});
