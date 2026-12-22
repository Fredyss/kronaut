// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ContentWarnings } from './content-warnings.tsx';

afterEach(cleanup);

const CLEAN = {
  complete: true,
  hiddenCharacters: 0,
  hiddenText: null,
  textDirection: false,
  links: [],
};

describe('ContentWarnings', () => {
  it('shows nothing when there is nothing to look at', () => {
    const { container } = render(<ContentWarnings warnings={{ ...CLEAN, settings: false }} />);
    expect(container.textContent).toBe('');
  });

  it('tells a reviewer about settings the page leaves out', () => {
    render(<ContentWarnings warnings={{ ...CLEAN, settings: true }} />);
    expect(screen.getByRole('note').textContent).toContain('Ask the sender about them.');
  });

  it('names every reason of a link', () => {
    const links = [
      {
        host: 'evil.example',
        typed: null,
        reasons: ['credentials', 'ip_address', 'encoded', 'masked', 'malformed'] as const,
      },
    ].map((link) => ({ ...link, reasons: [...link.reasons] }));
    render(<ContentWarnings warnings={{ ...CLEAN, links }} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });
});
