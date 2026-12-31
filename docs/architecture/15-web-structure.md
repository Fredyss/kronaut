# Web structure

Which way imports run between the folders of `apps/web/src`, what a route file may hold, and where a new page or module goes. Read it before adding a page or moving code between web folders.

**Status:** done. `pnpm check` keeps the web folders free of loops and in tier order, and the route files thin. [Code structure](13-code-structure.md) holds the general rules; this chapter applies them to the web app, as [Scheduling flow](14-scheduling-flow.md) does for the server. The [history](#history) note says how the folders got here.

## Direction

Each tier imports only tiers below it. Folders in one tier don't import each other (checked).

| Tier | Tier folder | Features | Owns |
|---|---|---|---|
| 1. Pages | `pages/` | `post-page`, `channels-page`, `groups-page`, `analytics-page`, `shell`, `settings` | Pages that put several features on one screen (the group settings page lists channels in each group's members dialog; the Analytics page sits beside the brand and group filters), the app chrome, the account and notification settings |
| 2. Views | `views/` | `calendar`, `approvals`, `evergreen`, `review`, `comments`, `audience` | The planning calendar, approval requests and decisions, the evergreen section, the review page a link's invitee opens, a post's comment threads for members, the comments from the networks with their page, count and list on the post page |
| 3. Actions | `actions/` | `post-actions`, `post-import`, `notifications`, `review-links` | Post menus and dialogs that open the composer, the CSV import dialog, the notification bell and panel, the share-for-review dialog and the review link settings page |
| 4. Lists | `lists/` | `inbox`, `media`, `system`, `rss-feeds`, `api-keys`, `webhooks`, `workspace-data` | The needs-action inbox, the media library with its brand image dialog, system status, RSS feeds, API keys, webhook endpoints and their deliveries, workspace exports, deleting a workspace and the undo |
| 5. Composer | `composer/` | `compose` | Drafting, editing, scheduling and submitting a post |
| 6. Content | `content/` | `saved-texts`, `tags`, `series`, `short-links` | Reusable text and channel signatures, labels, repeat rules, link shortening |
| 7. Records | `records/` | `posts`, `media`, `channels`, `brands`, `groups`, `workspace-apps`, `approval-policy`, `standing-approvals`, `restore-pause`, `onboarding`, `analytics`, `auth`, `theme` | Post queries and rules, the content document, the download button of a media file, channels and their dialogs, brands with their settings page, filter and style (`brands/style/`, whose styles query and image preview the media library uses too), account groups with their queries, writes and filter, the workspace's own provider apps, the approval policy, standing approvals with their queries, list row, revoke and notice, the notice of what a restore paused, the first-run checklist on the home page, metrics, sign-in and the step-up password dialog, button and reauth hook, the theme |
| Base | `base/` | `api`, `locale`, `providers`, `ui`, plus `@kronaut/*` | Client and errors, messages and formatting, platform names, app-wide UI |

A feature in tiers 1 to 7 imports another feature only through a line in [`feature-imports.json`](../../tools/lint/feature-imports.json); a base folder needs none. Type-only imports are outside both.

The tier check reads production value imports: a feature folder imports only lower tiers, base folders and the `i18n` catalogs, never a route file or a `src` root file. The catalogs in turn import only base folders and packages, so no feature reaches another through them. Each feature folder sits in the folder of its tier, as `apps/web/src/<tier folder>/<feature>/`, so the tree shows the direction, and a folder outside a tier folder fails the check. A new feature goes into its tier folder; a new tier goes into this table and [`tools/lint/folders.ts`](../../tools/lint/folders.ts) in the same PR. Moving a feature to another tier is a design decision, like a declared import.

`approval-policy` sits beside `approvals`, as on the server: `compose` reads the policy, and `approvals` reuses `compose/when/*` and `compose/issues.ts`, so a subfolder would keep the loop.

## Base folders

`api`, `locale`, `providers` and `ui` sit in `base/` and value-import only packages, their own files and each other (checked). `providers` qualifies because `providers/ui.ts` reads only `locale`.

`base/` is the app shell, and its bundle has no size-budget room for `temporal-polyfill`. [`tools/biome/noShellTemporal.grit`](../../tools/biome/noShellTemporal.grit) bans importing it in `apps/web/src/base` outside tests; time code goes in a feature.

`locale` holds everything about the reader's language and clock: messages, `useFormat` and `useFormats`, and in `locale/browser.ts` the browser's time zone, language and first day of the week.

## Wiring

- **`app.tsx`** builds the route tree: paths, `validateSearch`, `beforeLoad`, and which route file each route loads, lazily unless the page is in the shell. It also creates the query client and the router. The pages of the main navigation and the post page are defined in **`page-routes.tsx`**, the settings pages in **`settings-routes.tsx`**; `app.tsx` mounts both under its app route.
- **`routes/`** holds one file per page, which re-exports that page from its feature, including `not-found.tsx` (from `shell/`), plus `locale-root.tsx`, the locale gate around the router. The pages that `settings-routes.tsx` loads have theirs in `routes/settings/`, so neither folder passes the 25-file limit; a file keeps its name there, and so does its chunk.
- **`i18n/`** holds the message catalogs of the route groups (`ROUTE_GROUPS` in [`packages/i18n/i18n.config.ts`](../../packages/i18n/i18n.config.ts)). A file imports a group only if every route that loads it belongs to that group (checked by `i18n/route-catalogs.test.ts`). A section that another group's page loads by itself may bring its own group's catalog; `SECTIONS` in that test names it, today only the audience comments on the post page.
- **`main.tsx`** applies the theme and renders the app. The `src` root holds only these three files, `styles.css`, `routes/`, `i18n/`, `base/` and the tier folders (checked).

Each file in `routes/` and `i18n/` is a node of its own in the folder check, so `app.tsx`, `page-routes.tsx` and `settings-routes.tsx` loading every page is no loop, but a feature importing a route file that imports the feature is.

## Route files

A route file re-exports the page its route loads, and nothing else. Two checks hold this: a route file other than the locale gate `locale-root.tsx` holds only `export { … } from` lines, and no route file imports or re-exports `@tanstack/react-query` or `api/client.ts`. The page, its queries, mutations and forms live in the owning feature. Search validation and a guard live on the route in `page-routes.tsx`, in `settings-routes.tsx` for a settings page, or in `app.tsx` for a page outside the app shell, reading through a feature's query options:

```tsx
// settings-routes.tsx
const systemSettingsRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: 'system',
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery(context.client));
    if (!canReadSystem(me)) {
      throw redirect({ to: '/settings/account', replace: true });
    }
  },
  component: lazyRouteComponent(() => import('./routes/settings/system.tsx'), 'SystemSettingsPage'),
});

// routes/settings/system.tsx
export { SystemSettingsPage } from '../../lists/system/settings-page.tsx';
```

The route file stays because Vite names a lazy chunk after the module it loads, and [`.size-limit.ts`](../../apps/web/.size-limit.ts) budgets each route by that name. When a feature also loads a page lazily, as `post-actions` and `post-page` load the composer, the route's chunk becomes a small facade and the page gets a chunk of its own, named after its file. Each budget names its chunks exactly, so the composer entry lists both `compose` and `compose-page`; a new page chunk like that needs adding to its entry, or it counts as shared lazy.

A page reads its own search and params with `getRouteApi`, as before.

## Where new code goes

- **A new page:** a `<name>-page.tsx` in the feature it's about, a route file that re-exports it (in `routes/settings/` for a settings page), the route in `page-routes.tsx` (a settings page in `settings-routes.tsx`, one outside the app shell in `app.tsx`), and a budget in `.size-limit.ts`.
- **A page that puts features from different tiers on one screen:** a `<name>-page` folder in `pages/`, tier 1, like `post-page` and `channels-page`.
- **A settings page:** in the feature it configures (`content/tags/settings-page.tsx`, `views/approvals/settings-page.tsx`). Account-wide pages stay in `settings`.
- **A rule or query that several features read about posts:** `posts`. Only `destinations.ts`, `permissions.ts`, `queries.ts`, `refusal.ts`, `reschedule.ts` and `summary.ts` there join the shell's `data` chunk ([`vite.config.ts`](../../apps/web/vite.config.ts)), so a new file stays lazy unless you add it.
- **A browser or locale read, or a date format:** `locale`.
- **Something a lower folder needs from a higher one:** move that piece down to the folder that owns its concept, the way the moves in the [history](#history) note did. Don't add an import upward.

## History

This section is history. The paths it names in old PRs and commits are gone; use the current homes below and don't recreate the old files.

- **Before:** measured at `f6517c9`, files had no import cycle, but web folders formed two folder loops, and 16 of the 21 route files held page bodies with queries, mutations and forms. Shared rules sat in the folder that needed them first.
- **Fix:** one behaviour-preserving PR: every page, URL, search param, query key, mutation and message stayed the same. It added `folderCycles` for `web` and `fetchingRoutes` to `tools/lint/structure.test.ts`, and made `providers` a base folder.
- **Current homes of what moved:**
  - page bodies: a `*-page.tsx` in the feature each page is about; route files only re-export them
  - post permissions, editability, media reads and the content document (`permissions.ts`, `post-media.ts`, `doc.ts`): `records/posts/`
  - the approval policy reads: `records/approval-policy/queries.ts`
  - the approval request body: `composer/compose/submit/approval-body.ts`
  - date formats and browser reads: `base/locale/` (`formats.ts`, `browser.ts`)
  - the channel signature: `content/saved-texts/channel-signature.tsx`
  - the channels page: `pages/channels-page/`

## Rejected

- **Route definitions in the route files:** they would move every route out of `app.tsx` and rename every lazy chunk, for no change a reader sees. It can come later as its own PR.
- **Slots or callbacks to keep the channels page in `channels`:** a dependency hidden at runtime is harder to follow, as on the server.
