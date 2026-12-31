import type { PostMetric, PostMetrics, ProviderError } from '@kronaut/core';
import * as z from 'zod';
import { countOf, type ReadAgain, wholeOf } from './analytics.ts';
import { toProviderFailure } from './failure.ts';

const entry = z.looseObject({
  name: z.string(),
  values: z
    .array(z.looseObject({ value: z.unknown() }))
    .optional()
    .catch(undefined),
  total_value: z.looseObject({ value: z.unknown() }).optional().catch(undefined),
});

export const insights = z.looseObject({ data: z.array(z.unknown()) });
export type Insights = z.infer<typeof insights>;

export type InsightNames = Readonly<Record<string, PostMetric>>;

export function insightValue(
  body: Insights | undefined,
  name: string,
  parse: (value: unknown) => number | null = countOf,
): number | null {
  for (const item of body?.data ?? []) {
    const parsed = entry.safeParse(item).data;
    if (parsed?.name !== name) continue;
    return parse(parsed.total_value?.value ?? parsed.values?.at(-1)?.value);
  }
  return null;
}

export function insightMetrics(body: Insights | undefined, names: InsightNames): PostMetrics {
  return Object.fromEntries(
    Object.entries(names).map(([name, metric]) => [
      metric,
      insightValue(body, name, metric === 'avg_watch_ms' ? wholeOf : countOf),
    ]),
  );
}

const NO_DATA_CODES = new Set(['10', '200']);

function noData(error: ProviderError): boolean {
  if (error.kind !== 'permanent') return false;
  return NO_DATA_CODES.has(error.detail?.split('/')[0] ?? '');
}

// Meta answers a missing permission or a story with under 5 viewers with code 10 or 200: no data, not a failed read.
export async function insightsOrNone(read: () => Promise<Insights>): Promise<Insights | undefined> {
  try {
    return await read();
  } catch (error) {
    if (noData(toProviderFailure(error, 'none').error)) return undefined;
    throw error;
  }
}

interface ExtraNames {
  readonly names: InsightNames;
  readonly optional?: InsightNames;
}

// The basic counts were already read, so a failed insights call must not cost them; a transient one writes nothing, so it can't overwrite earlier values with NULL, and asks for another try.
export async function extraInsights(
  read: (names: InsightNames) => Promise<Insights>,
  { names, optional = {} }: ExtraNames,
  again: ReadAgain,
): Promise<PostMetrics> {
  const all = { ...names, ...optional };
  try {
    return insightMetrics(await read(all), all);
  } catch (error) {
    const failure = toProviderFailure(error, 'none').error;
    if (failure.kind === 'transient') {
      again(failure);
      return {};
    }
    // Meta refuses the whole request for one metric it doesn't know, so the others are asked for again without the optional ones.
    if (failure.kind === 'permanent' && !noData(failure) && Object.keys(optional).length > 0) {
      return {
        ...insightMetrics(undefined, optional),
        ...(await extraInsights(read, { names }, again)),
      };
    }
    if (failure.kind === 'permanent') return insightMetrics(undefined, all);
    throw error;
  }
}
