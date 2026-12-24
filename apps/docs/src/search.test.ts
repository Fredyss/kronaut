// @vitest-environment happy-dom
import { expect, test } from 'vitest';
import { buildSite } from './site.ts';

function find<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`The page has no ${selector}.`);
  return element;
}

test('Enter in the search opens the first result and closes the dialog', async () => {
  const { files } = buildSite();
  const html = files.get('quickstart.html') ?? '';
  document.body.innerHTML = html.replace(/^[\s\S]*<body[^>]*>/, '');
  await import(`data:text/javascript,${encodeURIComponent(files.get('docs.js') ?? '')}`);
  const dialog = find('#search', HTMLDialogElement);
  dialog.showModal();
  find('#results', HTMLElement).innerHTML = '<li><a href="#3-send-it">Send it</a></li>';

  find('#search form', HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));

  expect(location.hash).toBe('#3-send-it');
  expect(dialog.open).toBe(false);
});
