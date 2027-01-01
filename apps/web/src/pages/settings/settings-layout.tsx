import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from '@tanstack/react-router';
import { useApiClient } from '../../base/api/client.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { NetworkMenu } from '../../lists/system/provider-apps/network-menu.tsx';
import { canReadSystem } from '../../lists/system/status.ts';
import { canShareForReview } from '../../records/posts/permissions.ts';

const ACCOUNT_SECTION = {
  to: '/settings/account',
  label: () => settingsText.settings_account_title(),
} as const;

const MEMBER_SECTIONS = [
  { to: '/settings/approvals', label: () => settingsText.settings_approvals_title() },
  { to: '/settings/notifications', label: () => m.notifications_title() },
] as const;

const TAGS_SECTION = {
  to: '/settings/tags',
  label: () => settingsText.settings_tags_title(),
} as const;

const BRANDS_SECTION = {
  to: '/settings/brands',
  label: () => settingsText.settings_brand_list_title(),
} as const;

const GROUPS_SECTION = {
  to: '/settings/groups',
  label: () => settingsText.settings_groups_title(),
} as const;

const SAVED_TEXTS_SECTION = {
  to: '/settings/saved-texts',
  label: () => settingsText.settings_saved_texts_title(),
} as const;

const REVIEW_LINKS_SECTION = {
  to: '/settings/review-links',
  label: () => settingsText.settings_review_links_nav(),
} as const;

const FEEDS_SECTION = {
  to: '/settings/feeds',
  label: () => settingsText.settings_feeds_title(),
} as const;

const SHORT_LINKS_SECTION = {
  to: '/settings/short-links',
  label: () => settingsText.settings_short_links_title(),
} as const;

const WORKSPACE_APPS_SECTION = {
  to: '/settings/workspace-apps',
  label: () => settingsText.settings_workspace_apps_nav(),
} as const;

const WEBHOOKS_SECTION = {
  to: '/settings/webhooks',
  label: () => settingsText.settings_webhooks_nav(),
} as const;

const API_KEYS_SECTION = {
  to: '/settings/api-keys',
  label: () => settingsText.settings_api_keys_nav(),
} as const;

const STORAGE_SECTION = {
  to: '/settings/storage',
  label: () => settingsText.settings_storage_nav(),
} as const;

const WORKSPACE_DATA_SECTION = {
  to: '/settings/workspace-data',
  label: () => settingsText.settings_workspace_data_nav(),
} as const;

const NETWORKS_SECTION = {
  to: '/settings/networks',
  label: () => settingsText.settings_networks_nav(),
} as const;

const SYSTEM_SECTION = {
  to: '/settings/system',
  label: () => settingsText.settings_system_title(),
} as const;

const SECTION =
  '-mb-px block whitespace-nowrap border-transparent border-b-2 px-3 py-2 text-muted-foreground text-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:mb-0 md:rounded-md md:border-b-0 md:hover:bg-accent aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground md:aria-[current=page]:bg-accent aria-[current=true]:border-primary aria-[current=true]:font-medium aria-[current=true]:text-foreground';
const SELF_HOSTING_GUIDE =
  'https://github.com/Fredyss/kronaut/blob/main/docs/guides/self-hosting.md#4-start';

function NetworksSection({ workspaceId }: { readonly workspaceId: string }) {
  const { to, label } = NETWORKS_SECTION;
  const path = useLocation({ select: (location) => location.pathname });
  const onNetwork = path.startsWith(`${to}/`);
  return (
    <>
      <Link
        to={to}
        activeOptions={{ exact: true, includeSearch: false }}
        aria-current={onNetwork ? 'true' : undefined}
        className={SECTION}
      >
        {label()}
      </Link>
      {onNetwork || path === to ? <NetworkMenu workspaceId={workspaceId} /> : null}
    </>
  );
}

function ProviderGuidesHint() {
  return (
    <p className="text-muted-foreground text-xs">
      {settingsText.settings_provider_guides_hint()}{' '}
      <a
        href={SELF_HOSTING_GUIDE}
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-4"
      >
        {settingsText.settings_provider_guides_hint_link()}
      </a>
    </p>
  );
}

function SourceCodeLink({ href }: { readonly href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-muted-foreground text-xs underline underline-offset-4 hover:text-foreground"
    >
      {settingsText.settings_source_code_link()}
    </a>
  );
}

export function SettingsLayout() {
  const client = useApiClient();
  const me = useQuery(meQuery(client)).data;
  const workspace = me?.workspaces[0];
  const role = workspace?.role;
  const writer = isManager(role ?? '');
  const operator = canReadSystem(me);
  const isOwner = role === 'owner';
  const showGuidesHint = writer && me?.instanceAdminsConfigured === false;
  const sections = [
    ACCOUNT_SECTION,
    ...(role === undefined ? [] : MEMBER_SECTIONS),
    ...(writer ? [TAGS_SECTION, BRANDS_SECTION, GROUPS_SECTION] : []),
    ...(role === undefined ? [] : [SAVED_TEXTS_SECTION]),
    ...(canShareForReview(role ?? '') ? [REVIEW_LINKS_SECTION] : []),
    ...(writer
      ? [
          FEEDS_SECTION,
          SHORT_LINKS_SECTION,
          ...(operator ? [NETWORKS_SECTION] : []),
          WORKSPACE_APPS_SECTION,
          WEBHOOKS_SECTION,
          API_KEYS_SECTION,
          STORAGE_SECTION,
        ]
      : []),
    ...(isOwner ? [WORKSPACE_DATA_SECTION] : []),
    ...(operator ? [SYSTEM_SECTION] : []),
  ];
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:flex-row md:gap-10 md:p-6">
      <div className="flex flex-col gap-4 md:w-48 md:shrink-0">
        <h1 className="font-semibold text-2xl tracking-tight">{m.settings_title()}</h1>
        <nav
          aria-label={settingsText.settings_nav_label()}
          className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0"
        >
          <ul className="flex border-b md:flex-col md:gap-1 md:border-b-0">
            {sections.map((section) => (
              <li key={section.to}>
                {section === NETWORKS_SECTION && workspace !== undefined ? (
                  <NetworksSection workspaceId={workspace.id} />
                ) : (
                  <Link to={section.to} className={SECTION}>
                    {section.label()}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        {showGuidesHint ? <ProviderGuidesHint /> : null}
        {me?.sourceUrl === undefined ? null : <SourceCodeLink href={me.sourceUrl} />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  );
}
