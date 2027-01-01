import { readdirSync, readFileSync } from 'node:fs';

type Budget = readonly [chunks: string | readonly string[], limit: string];

const ASSETS = 'dist/web/assets';
const HASHED = /^-[\w-]{8}\.js$/;

// Only what index.html loads is the shell; chunks shared by lazy routes arrive later and are budgeted apart.
// The preloaded English catalog is budgeted with the other catalogs.
function shellChunks(): string[] {
  const html = readFileSync('dist/web/index.html', 'utf8');
  return [...new Set(html.match(/assets\/[^"']+\.js/g) ?? [])]
    .filter((path) => !path.startsWith('assets/en-'))
    .map((path) => `dist/web/${path}`);
}

const CATALOG_LIMITS = [
  ['compose', '8 KB'],
  ['calendar', '8 KB'],
  ['media', '8 KB'],
  ['inbox', '8 KB'],
  ['settings', '12 KB'],
  ['integrations', '9 KB'],
  ['system', '8 KB'],
  ['analytics', '8 KB'],
  ['review', '8 KB'],
  ['post', '8 KB'],
  ['channels', '8 KB'],
  ['workspace', '8 KB'],
  ['sharing', '8 KB'],
  ['account', '8 KB'],
] as const;

const ROUTE_CATALOGS = CATALOG_LIMITS.flatMap(([group, limit]) =>
  ['en', 'sk', 'cs'].map((locale): [string, Budget] => [
    `${group}-${locale} messages JS`,
    [`messages-${group}-${locale}`, limit],
  ]),
);

const LAZY: Readonly<Record<string, Budget>> = {
  'en messages JS': ['en', '12 KB'],
  'sk messages JS': ['sk', '14 KB'],
  'cs messages JS': ['cs', '14 KB'],
  'composer route JS': [['compose', 'compose-page'], '40 KB'],
  'post status route JS': ['post', '40 KB'],
  'calendar route JS': ['calendar', '40 KB'],
  'channels route JS': [['channels', 'connect-option'], '40 KB'],
  'inbox route JS': ['inbox', '40 KB'],
  'media library route JS': [['media', 'tile'], '40 KB'],
  'settings layout JS': ['settings-layout', '40 KB'],
  'account settings route JS': ['account', '40 KB'],
  'second factor route JS': [
    [
      'account-second-factor',
      'account-setup-link',
      'factor-change',
      'recovery-codes',
      'second-factor-bar',
    ],
    '15 KB',
  ],
  'reset password route JS': [['reset-password', 'link-token'], '3 KB'],
  'sign-in JS': [['login', 'passkey-sign-in', 'passkey-support', 'auth-layout'], '3 KB'],
  'sign-up JS': [['account-sign-up', 'password-policy', 'use-page-state'], '4 KB'],
  'approval settings route JS': ['settings-approvals', '40 KB'],
  'notification settings route JS': ['settings-notifications', '40 KB'],
  'tag settings route JS': ['settings-tags', '40 KB'],
  'brand settings route JS': ['settings-brands', '40 KB'],
  'brand style route JS': [['settings-brand-style', 'style-page'], '40 KB'],
  'group settings route JS': ['settings-groups', '40 KB'],
  'saved text settings route JS': ['settings-saved-texts', '40 KB'],
  'review link settings route JS': ['sharing-review-links', '40 KB'],
  'feed settings route JS': ['settings-feeds', '40 KB'],
  'short link settings route JS': ['settings-short-links', '40 KB'],
  'storage settings route JS': ['workspace-storage', '40 KB'],
  'workspace data settings route JS': ['workspace-data', '40 KB'],
  'workspace app settings route JS': ['settings-workspace-apps', '40 KB'],
  'webhook settings route JS': ['integrations-webhooks', '40 KB'],
  'API key settings route JS': ['integrations-api-keys', '40 KB'],
  'system settings route JS': ['system', '40 KB'],
  'networks settings route JS': [['system-networks', 'networks-page'], '40 KB'],
  'provider apps query JS': ['queries', '1 KB'],
  'network guide route JS': [['system-network', 'network-page'], '40 KB'],
  'analytics route JS': ['analytics', '40 KB'],
  'review route JS': ['review', '40 KB'],
  'notifications panel JS': ['panel', '10 KB'],
  'editor JS': ['editor', '130 KB'],
  'text limits JS': ['text-limits', '5 KB'],
  'X counter JS': ['x-count', '7 KB'],
  'brand image dialog JS': ['make-dialog', '15 KB'],
  'preview JS': ['preview', '10 KB'],
  'post actions JS': ['entry-actions', '10 KB'],
  'queue editor JS': ['queue-editor', '10 KB'],
  'followers JS': ['followers', '10 KB'],
  'best times JS': [['best-times', 'channel-best-times', 'time-suggestions'], '5 KB'],
  'groups menu JS': ['groups-panel', '5 KB'],
  'group members JS': ['members', '5 KB'],
  'tags JS': ['picker', '10 KB'],
  'brand and group filter JS': [['brand-filter', 'group-filter'], '5 KB'],
  'name field JS': ['name-field', '5 KB'],
  'repeat control JS': ['repeat-fieldset', '5 KB'],
  'CSV import JS': ['import-dialog', '10 KB'],
  'share for review JS': ['share-dialog', '10 KB'],
  'post comments JS': [['post-comments', 'comment-queries'], '10 KB'],
  'waiting posts JS': ['waiting', '1 KB'],
  'add channel JS': ['add-channel', '5 KB'],
  'standing approvals JS': ['channel-section', '5 KB'],
  'standing approvals shared JS': [
    [
      'standing',
      'reauthenticate',
      'password-dialog',
      'confirmed',
      'step-up-button',
      'stale-passkeys',
    ],
    '6 KB',
  ],
  'paged list JS': ['useInfiniteQuery', '1 KB'],
  'parallel queries JS': ['useQueries', '2 KB'],
  'write helpers JS': ['write-helpers', '3 KB'],
  'passkey prompt JS': [['passkey-browser', 'passkey-prompt'], '3 KB'],
  'sign-in code JS': [['code-step', 'code-field'], '3 KB'],
  'content warnings and delay JS': [['content-warnings', 'minutes'], '1 KB'],
  'video cover JS': ['video-cover', '1 KB'],
  'TikTok consent JS': ['consent', '4 KB'],
  'approval form JS': ['approval-body', '5 KB'],
  'send again question JS': [['duplicate-confirm', 'unconfirmed'], '2 KB'],
  'download and keep JS': [['keep', 'clearing-day', 'one-press', 'original'], '3 KB'],
  ...Object.fromEntries(ROUTE_CATALOGS),
};

const PENDING = new Set<string>();

const ASSET_FILES = readdirSync(ASSETS).filter((file) => file.endsWith('.js'));

// A glob like post-*.js would also catch post-media-*.js, so match the chunk name exactly.
function namedChunks(names: string | readonly string[]): string[] {
  return ASSET_FILES.filter((file) =>
    [names].flat().some((name) => file.startsWith(name) && HASHED.test(file.slice(name.length))),
  ).map((file) => `${ASSETS}/${file}`);
}

function sharedLazyChunks(shell: readonly string[]): string[] {
  const named = Object.values(LAZY).flatMap(([names]) => namedChunks(names));
  return ASSET_FILES.map((file) => `${ASSETS}/${file}`).filter(
    (path) => !shell.includes(path) && !named.includes(path),
  );
}

const shell = shellChunks();

export default [
  { name: 'shell JS', path: shell, limit: '142 KB', gzip: true },
  // size-limit fails on an empty path; only a budget set up before its factory task merges may match nothing yet.
  ...Object.entries(LAZY)
    .map(([name, [names, limit]]) => ({ name, path: namedChunks(names), limit, gzip: true }))
    .filter((check) => check.path.length > 0 || !PENDING.has(check.name)),
  { name: 'shared lazy JS', path: sharedLazyChunks(shell), limit: '32 KB', gzip: true },
  { name: 'CSS', path: `${ASSETS}/*.css`, limit: '25 KB', gzip: true },
];
