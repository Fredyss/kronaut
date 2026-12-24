const byId = (id) => document.getElementById(id);
const hero = byId('hero');
const card = byId('card');

const PHOTOS =
  'rocks hand night black board dusk dj track blur red crowd vanview shoe van hoodie cream pink coast camera decks run set wave skate'.split(
    ' ',
  );
const CLIPS = [1, 4, 3, 7, 5, 9, 2, 6, 8, 10, 12, 11];

const FIELDS = {
  wide: {
    cols: 12,
    rows: 6,
    from: [10, 4],
    covered: (col, row) => row > 1 && row < 6 && (col < 7 || (col > 8 && col < 12)),
  },
  mid: { cols: 8, rows: 6, from: [7, 4], covered: (_, row) => row > 1 && row < 6 },
  small: {
    cols: 4,
    rows: 13,
    from: [2, 10],
    covered: (col, row) => (row > 1 && row < 7) || (row > 7 && row < 13 && col < 4),
  },
};

function fieldName() {
  if (innerWidth > 1240) return 'wide';
  return innerWidth > 620 ? 'mid' : 'small';
}

function tile(src, col, row, [fromCol, fromRow]) {
  const box = document.createElement('div');
  box.className = 't';
  box.setAttribute('aria-hidden', 'true');
  box.style.gridArea = `${row} / ${col}`;
  const delay = Math.round(Math.hypot(col - fromCol, row - fromRow) * 80);
  box.style.setProperty('--d', `${delay}ms`);
  const image = new Image(300, 300);
  image.alt = '';
  image.src = src;
  box.append(image);
  return box;
}

function paint(name) {
  for (const old of hero.querySelectorAll('.t')) old.remove();
  const { cols, rows, from, covered } = FIELDS[name];
  const cells = Array.from({ length: cols * rows }, (_, n) => [
    (n % cols) + 1,
    Math.floor(n / cols) + 1,
  ]).filter(([col, row]) => !covered(col, row));
  let photo = 0;
  let clip = 0;
  cells.forEach(([col, row], n) => {
    const src =
      n % 3 === 1
        ? `/img/clip-${CLIPS[clip++ % CLIPS.length]}.webp`
        : `/img/tile-${PHOTOS[photo++ % PHOTOS.length]}.webp`;
    hero.append(tile(src, col, row, from));
  });
}

let painted = fieldName();
paint(painted);
addEventListener('resize', () => {
  if (painted === fieldName()) return;
  painted = fieldName();
  paint(painted);
});

function lightUp() {
  hero.classList.add('dark-again');
  hero.classList.remove('clear');
  hero.getBoundingClientRect();
  hero.classList.remove('dark-again');
  hero.classList.add('clear');
}

byId('approve').addEventListener('click', () => {
  const on = card.classList.toggle('done');
  byId('state').textContent = on ? 'Approved' : 'Waiting for approval';
  byId('approve').textContent = on ? 'Undo' : 'Approve';
  if (on) lightUp();
});
setTimeout(lightUp, 900);

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stopped = new WeakSet();

const switches = new Map();

function mark(video) {
  const off = stopped.has(video);
  const button = switches.get(video);
  button.classList.toggle('on', !off);
  button.setAttribute(
    'aria-label',
    `${off ? 'Play' : 'Pause'} ${video.getAttribute('aria-label')}`,
  );
}

function stop(video) {
  stopped.add(video);
  video.pause();
  mark(video);
}

function play(video) {
  if (!video.src) video.src = video.dataset.src;
  if (video.error) video.load();
  video.play().catch(({ name }) => {
    if (name !== 'AbortError') stop(video);
  });
}

function addSwitch(video) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'play';
  button.addEventListener('click', () => {
    if (!stopped.delete(video)) {
      stop(video);
      return;
    }
    mark(video);
    play(video);
  });
  switches.set(video, button);
  if (still) stopped.add(video);
  mark(video);
  video.after(button);
}

const seen = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) target.pause();
      else if (!stopped.has(target)) play(target);
    }
  },
  { threshold: 0.25 },
);
const videos = document.querySelectorAll('video[data-src]');
for (const video of videos) addSwitch(video);
addEventListener('load', () => {
  for (const video of videos) seen.observe(video);
});

const CAPTIONS = [
  'Posts, reels and every brand share one calendar. Drag a scheduled post to another day to move it. A post approved for a set time stays put until you approve the new one.',
  'The post sits next to the decision, so you always see what you are approving.',
  'Write once, then adjust the text for each network and check the preview.',
];
const tabs = CAPTIONS.map((_, n) => byId(`tab${n}`));

function showTab(shown) {
  tabs.forEach((tab, n) => {
    const on = n === shown;
    const panel = byId(`s${n}`);
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    panel.hidden = !on;
    panel.classList.toggle('in', on);
  });
  byId('cap').textContent = CAPTIONS[shown];
}

const TARGETS = {
  ArrowRight: (n) => (n + 1) % tabs.length,
  ArrowLeft: (n) => (n + tabs.length - 1) % tabs.length,
  Home: () => 0,
  End: () => tabs.length - 1,
};
tabs.forEach((tab, n) => {
  tab.tabIndex = n === 0 ? 0 : -1;
  tab.addEventListener('click', () => showTab(n));
  tab.addEventListener('keydown', (event) => {
    const next = TARGETS[event.key]?.(n);
    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    showTab(next);
    tabs[next].focus();
  });
});

const menu = document.querySelector('.menu');
addEventListener('click', ({ target }) => {
  if (target.closest('.menu a') || !menu.contains(target)) menu.open = false;
});
addEventListener('keydown', ({ key }) => {
  if (key !== 'Escape' || !menu.open) return;
  menu.open = false;
  menu.querySelector('summary').focus();
});
