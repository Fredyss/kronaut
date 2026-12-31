import {
  type BaseContext,
  type PostMetrics,
  type ProviderError,
  ProviderFailure,
} from '@kronaut/core';
import * as z from 'zod';
import { wholeOf } from '../_kit/analytics.ts';
import { type BodyFailure, callJson } from '../_kit/call.ts';
import { toProviderFailure } from '../_kit/failure.ts';
import { failureFromBody, PACIFIC, reasonOf } from './errors.ts';

const REPORTS_URL = 'https://youtubeanalytics.googleapis.com/v2/reports';
// The API wants a start date; YouTube's first day covers the whole life of any video.
const SINCE = '2005-02-14';
const MINUTE_MS = 60_000;
const SECOND_MS = 1000;
const PASSING_REASONS: ReadonlySet<string> = new Set([
  'rateLimitExceeded',
  'userRateLimitExceeded',
  'concurrentLimitExceeded',
  'servingLimitExceeded',
]);

const report = z.looseObject({
  columnHeaders: z.array(z.looseObject({ name: z.string() })),
  rows: z.array(z.array(z.unknown())).optional(),
});

function reportUrl(ctx: BaseContext, ids: readonly string[]): URL {
  const url = new URL(REPORTS_URL);
  url.search = new URLSearchParams({
    ids: 'channel==MINE',
    startDate: SINCE,
    endDate: ctx.now().toZonedDateTimeISO(PACIFIC).toPlainDate().toString(),
    dimensions: 'video',
    metrics: 'estimatedMinutesWatched,averageViewDuration',
    filters: `video==${ids.join(',')}`,
    sort: '-estimatedMinutesWatched',
    maxResults: String(ids.length),
  }).toString();
  return url;
}

function watchTimes(
  { columnHeaders, rows }: z.infer<typeof report>,
  ids: readonly string[],
): Map<string, PostMetrics> {
  const column = (name: string) => columnHeaders.findIndex((header) => header.name === name);
  const video = column('video');
  const total = column('estimatedMinutesWatched');
  const average = column('averageViewDuration');
  const byId = new Map((rows ?? []).map((row) => [row[video], row]));
  return new Map(
    ids.map((id) => {
      const row = byId.get(id);
      const watched = wholeOf(row?.[total], MINUTE_MS);
      const mean = wholeOf(row?.[average], SECOND_MS);
      const underAMinute = watched === 0 && mean !== null && mean > 0;
      return [id, { watch_ms: underAMinute ? null : watched, avg_watch_ms: mean }];
    }),
  );
}

// Google answers a short rate limit with 403, like a spent quota or an API that is switched off; only the reason tells them apart.
const reportFailure: BodyFailure = (response, text, effect, now) => {
  const reason = reasonOf(text);
  return response.status === 403 && reason !== undefined && PASSING_REASONS.has(reason)
    ? new ProviderFailure({ kind: 'transient', detail: `403/${reason}` })
    : failureFromBody(response, text, effect, now);
};

interface WatchTimes {
  readonly byId: ReadonlyMap<string, PostMetrics>;
  readonly again?: ProviderError;
}

// A second API with its own switch in Google Cloud and its own quota: whatever it answers must not cost the counts already read, stop the channel or replace an earlier value. Only a passing failure is worth another try.
export async function readWatchTimes(
  ctx: BaseContext,
  token: string,
  ids: readonly string[],
): Promise<WatchTimes> {
  if (ids.length === 0) return { byId: new Map() };
  const init = { headers: { Authorization: `Bearer ${token}` } };
  try {
    const request = { url: reportUrl(ctx, ids), init, schema: report };
    return { byId: watchTimes(await callJson(ctx, 'none', request, reportFailure), ids) };
  } catch (error) {
    const reason = toProviderFailure(error, 'none').error;
    ctx.logger.warn(
      { reason: reason.kind, ...('detail' in reason ? { detail: reason.detail } : {}) },
      'youtube watch time could not be read; is the YouTube Analytics API enabled?',
    );
    return { byId: new Map(), ...(reason.kind === 'transient' ? { again: reason } : {}) };
  }
}
