import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Button } from './button.tsx';

it('keeps an edge on the outline button in dark mode, where popovers share its fill', () => {
  const classes = renderToStaticMarkup(<Button variant="outline">Undo</Button>);
  expect(classes).toContain('dark:border-input');
  expect(classes).not.toContain('dark:border-transparent');
});
