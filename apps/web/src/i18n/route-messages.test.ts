import { expect, it } from 'vitest';
import { applyLocale, loadLocale } from '../base/locale/i18n.ts';
import { routeMessages } from './route-messages.ts';

it('speaks the language of the account also from a message a page took before it was known', async () => {
  const english = {
    hello: () => 'Hello',
    files: ({ count }: { count: number }) => `${count} files`,
  };
  const slovak = {
    hello: () => 'Ahoj',
    files: ({ count }: { count: number }) => `${count} súborov`,
  };
  const m = await routeMessages(english, { sk: async () => slovak, cs: async () => english });
  const taken = { hello: m.hello, files: m.files };
  expect(taken.hello()).toBe('Hello');
  await loadLocale('sk');
  applyLocale('sk');
  expect([taken.hello(), taken.files({ count: 7 }), m.hello()]).toEqual([
    'Ahoj',
    '7 súborov',
    'Ahoj',
  ]);
  applyLocale('en');
  expect(taken.hello()).toBe('Hello');
});
