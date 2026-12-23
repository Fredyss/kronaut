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

let touched = false;

function setApproved(on) {
  hero.classList.toggle('clear', on);
  card.classList.toggle('done', on);
  byId('state').textContent = on ? 'Approved' : 'Waiting for approval';
  byId('approve').textContent = on ? 'Undo' : 'Approve';
}

byId('approve').addEventListener('click', () => {
  touched = true;
  setApproved(!hero.classList.contains('clear'));
});
setTimeout(() => {
  if (!touched) setApproved(true);
}, 1800);

function playWhenSeen() {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) {
          target.pause();
          continue;
        }
        if (!target.src) target.src = target.dataset.src;
        target.play().catch(() => {});
      }
    },
    { threshold: 0.25 },
  );
  for (const video of document.querySelectorAll('video[data-src]')) seen.observe(video);
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('load', playWhenSeen);
}

const CAPTIONS = [
  'Posts, reels and every brand share one calendar. Drag one to another day to move it.',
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

const STEPS = { ArrowRight: 1, ArrowLeft: tabs.length - 1 };
tabs.forEach((tab, n) => {
  tab.tabIndex = n === 0 ? 0 : -1;
  tab.addEventListener('click', () => showTab(n));
  tab.addEventListener('keydown', ({ key }) => {
    const step = STEPS[key];
    if (step === undefined) return;
    const next = (n + step) % tabs.length;
    showTab(next);
    tabs[next].focus();
  });
});

for (const link of document.querySelectorAll('.menu a')) {
  link.addEventListener('click', () => link.closest('details').removeAttribute('open'));
}
