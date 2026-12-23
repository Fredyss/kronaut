# Analytics

## Sub-features

- Totals, the views and engagements of what was published per day (per week over 90 days), a channel table and top posts.
- Filters by period, brand, group, channel and post type, kept in the URL.

## How a user gets there

- **Analytics** in the main navigation (`/analytics`), for every role with `analytics:read`.

## Driving it

- Opens Analytics from the navigation and picks 90 days.
- Opens a link with a post type filter, sees it selected and clears it.

## Gotchas

- Nothing is ever published here, so the drive proves the filters and not the charts. To see the charts, insert published destinations and `post_metric_snapshots` rows into the test Postgres.
- The seed has one channel with one post type, so the channel filter stays hidden, and the post type filter shows only while the URL names a type.
