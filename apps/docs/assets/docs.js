const RESULTS = 12;
const byId = (id) => document.getElementById(id);
const dialog = byId('search');
const query = byId('query');
const results = byId('results');
const found = byId('found');
async function loadIndex() {
  try {
    return (await import('/search-index.js')).entries;
  } catch {
    return null;
  }
}

function scoreOf(entry, words) {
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

function excerpt(text, words) {
  const at = Math.max(0, text.toLowerCase().indexOf(words[0]) - 40);
  return `${at > 0 ? '…' : ''}${text.slice(at, at + 140)}${text.length > at + 140 ? '…' : ''}`;
}

function resultItem(entry, words) {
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

async function search() {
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

function openSearch() {
  if (!dialog.open) dialog.showModal();
  query.select();
  void loadIndex();
}

function onKey(event) {
  const typing = event.target.closest('input, textarea') !== null;
  const slash = event.key === '/' && !typing;
  const command = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey);
  if (!slash && !command) return;
  event.preventDefault();
  openSearch();
}

function moveInResults(event) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const stops = [query, ...results.querySelectorAll('a')];
  const step = event.key === 'ArrowDown' ? 1 : -1;
  const next = stops[stops.indexOf(document.activeElement) + step];
  if (next === undefined) return;
  event.preventDefault();
  next.focus();
}

async function copyCode(button) {
  const code = button.parentElement.querySelector('code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    button.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren(code);
    button.textContent = 'Selected';
  }
  setTimeout(() => {
    button.textContent = 'Copy';
  }, 1600);
}

function switchTheme() {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const next = (root.dataset.theme ?? system) === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  localStorage.setItem('theme', next);
}

byId('find').addEventListener('click', openSearch);
byId('theme').addEventListener('click', switchTheme);
query.addEventListener('input', () => {
  void search();
});
query.closest('form').addEventListener('submit', (event) => {
  const first = results.querySelector('a');
  if (event.submitter?.matches('button') && document.activeElement !== query) return;
  event.preventDefault();
  if (first === null) return;
  location.href = first.href;
});
dialog.addEventListener('keydown', moveInResults);
results.addEventListener('click', () => dialog.close());
document.addEventListener('keydown', onKey);
for (const button of document.querySelectorAll('.copy')) {
  button.addEventListener('click', () => {
    void copyCode(button);
  });
}
const side = document.querySelector('.side');
const current = side?.querySelector('[aria-current]');
if (current) side.scrollTop = current.offsetTop - side.offsetTop - side.clientHeight / 2;
