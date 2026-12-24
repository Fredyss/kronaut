import type { Entry } from '../search.ts';

const RESULTS = 12;
const INDEX = '/search-index.js';

function one<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`The page has no ${selector}.`);
  return element;
}

const dialog = one('#search', HTMLDialogElement);
const query = one('#query', HTMLInputElement);
const results = one('#results', HTMLElement);
const found = one('#found', HTMLElement);

function isIndex(value: unknown): value is { readonly entries: readonly Entry[] } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'entries' in value &&
    Array.isArray(value.entries)
  );
}

async function loadIndex(): Promise<readonly Entry[] | null> {
  try {
    const loaded: unknown = await import(INDEX);
    return isIndex(loaded) ? loaded.entries : null;
  } catch {
    return null;
  }
}

function scoreOf(entry: Entry, words: readonly string[]): number {
  const heading = `${entry.heading} ${entry.page}`.toLowerCase();
  const text = entry.text.toLowerCase();
  let score = entry.heading === '' ? 1 : 0;
  for (const word of words) {
    if (heading.includes(word)) score += 10;
    else if (text.includes(word)) score += 2;
    else return 0;
  }
  return score;
}

function excerpt(text: string, words: readonly string[]): string {
  const at = Math.max(0, text.toLowerCase().indexOf(words[0] ?? '') - 40);
  return `${at > 0 ? '…' : ''}${text.slice(at, at + 140)}${text.length > at + 140 ? '…' : ''}`;
}

function resultItem(entry: Entry, words: readonly string[]): HTMLLIElement {
  const item = document.createElement('li');
  const link = document.createElement('a');
  const title = document.createElement('strong');
  const text = document.createElement('span');
  link.href = entry.url;
  title.textContent = entry.heading === '' ? entry.page : `${entry.page}: ${entry.heading}`;
  text.textContent = excerpt(entry.text, words);
  link.append(title, text);
  item.append(link);
  return item;
}

async function search(): Promise<void> {
  const words = query.value.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    results.replaceChildren();
    found.textContent = '';
    return;
  }
  const typed = query.value;
  const entries = await loadIndex();
  if (query.value !== typed) return;
  if (entries === null) {
    found.textContent = "The search didn't load. Check your connection and reload the page.";
    return;
  }
  const best = entries
    .map((entry) => ({ entry, score: scoreOf(entry, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, RESULTS);
  results.replaceChildren(...best.map(({ entry }) => resultItem(entry, words)));
  found.textContent = best.length === 0 ? 'Nothing found. Try another word.' : '';
}

function openSearch(): void {
  if (!dialog.open) dialog.showModal();
  query.select();
  void loadIndex();
}

function onKey(event: KeyboardEvent): void {
  const typing =
    event.target instanceof Element && event.target.closest('input, textarea') !== null;
  const slash = event.key === '/' && !typing;
  const command = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey);
  if (!slash && !command) return;
  event.preventDefault();
  openSearch();
}

function moveInResults(event: KeyboardEvent): void {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const stops: HTMLElement[] = [query, ...results.querySelectorAll('a')];
  const step = event.key === 'ArrowDown' ? 1 : -1;
  const focused = document.activeElement;
  const at = focused instanceof HTMLElement ? stops.indexOf(focused) : -1;
  const next = stops[at + step];
  if (next === undefined) return;
  event.preventDefault();
  next.focus();
}

async function copyCode(button: HTMLButtonElement): Promise<void> {
  const code = button.parentElement?.querySelector('code');
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code.textContent);
    button.textContent = 'Copied';
  } catch {
    getSelection()?.selectAllChildren(code);
    button.textContent = 'Selected';
  }
  setTimeout(() => {
    button.textContent = 'Copy';
  }, 1600);
}

function switchTheme(): void {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const next = (root.dataset.theme ?? system) === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  localStorage.setItem('theme', next);
}

one('#find', HTMLButtonElement).addEventListener('click', openSearch);
one('#theme', HTMLButtonElement).addEventListener('click', switchTheme);
query.addEventListener('input', () => {
  void search();
});
query.form?.addEventListener('submit', (event) => {
  const first = results.querySelector('a');
  if (event.submitter?.matches('button') && document.activeElement !== query) return;
  event.preventDefault();
  first?.click();
});
dialog.addEventListener('keydown', moveInResults);
results.addEventListener('click', () => dialog.close());
document.addEventListener('keydown', onKey);
for (const button of document.querySelectorAll<HTMLButtonElement>('button.copy')) {
  button.addEventListener('click', () => {
    void copyCode(button);
  });
}
const side = document.querySelector<HTMLElement>('.side');
const current = side?.querySelector<HTMLElement>('[aria-current]');
if (side && current) side.scrollTop = current.offsetTop - side.offsetTop - side.clientHeight / 2;
