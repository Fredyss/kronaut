import {
  type Client,
  type SeriesStopResponse,
  seriesGet,
  seriesResume,
  seriesStop,
} from '@kronaut/sdk';
import { Button, toast } from '@kronaut/ui';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { useWallFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as postText } from '../../i18n/post.ts';
import { useRuleText } from './rule-text.ts';

interface SeriesScope {
  readonly workspaceId: string;
  readonly seriesId: string;
}

function seriesQuery(client: Client, path: SeriesScope) {
  return queryOptions({
    queryKey: ['series', path.workspaceId, path.seriesId],
    queryFn: async () => (await seriesGet({ client, path })).data,
  });
}

type Series = SeriesStopResponse;
type SeriesAction = 'stop' | 'resume';

export function useSeriesAction(path: SeriesScope) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('replace');
  return useMutation({
    mutationFn: async (operation: SeriesAction): Promise<Series> => {
      const call = operation === 'stop' ? seriesStop : seriesResume;
      return (await key.send({ operation, path }, (keyed) => call({ client, ...keyed }))).data;
    },
    onSuccess: (series) => {
      key.done();
      queryClient.setQueryData(seriesQuery(client, path).queryKey, series);
    },
    onError: (error) => {
      key.failed(error);
      if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: seriesQuery(client, path).queryKey }),
  });
}

function StopConfirm({
  pending,
  onConfirm,
  onClose,
}: {
  readonly pending: boolean;
  onConfirm(): void;
  onClose(): void;
}) {
  const confirm = useRef<HTMLButtonElement>(null);
  useEffect(() => confirm.current?.focus(), []);
  return (
    <fieldset
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
      className="flex flex-col gap-3 rounded-lg border border-destructive/40 p-3 text-sm"
    >
      <legend className="sr-only">{postText.series_stop()}</legend>
      <p>{postText.series_stop_body()}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          ref={confirm}
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={onConfirm}
        >
          {postText.series_stop()}
        </Button>
        <Button size="sm" variant="ghost" onClick={onClose}>
          {m.inbox_cancel()}
        </Button>
      </div>
    </fieldset>
  );
}

function stateOf(series: Series): string {
  return series.stateReason === 'advance_failed' ? 'failed' : series.state;
}

export function SeriesSection(scope: SeriesScope) {
  const client = useApiClient();
  const series = useQuery(seriesQuery(client, scope)).data;
  const ruleText = useRuleText();
  const wall = useWallFormat();
  const action = useSeriesAction(scope);
  const [confirming, setConfirming] = useState(false);
  if (series === undefined) return null;
  const live = series.state === 'active' || series.state === 'paused';
  return (
    <section className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-sm">
      <h2 className="font-medium">{m.repeat_label()}</h2>
      {ruleText(series.rule).map((line) => (
        <p key={line}>{line}</p>
      ))}
      {series.state === 'active' && series.nextLocal !== null ? (
        <p className="text-muted-foreground">
          {postText.series_next({ when: wall(series.nextLocal), tz: series.timezone })}
        </p>
      ) : null}
      {series.state === 'active' ? null : (
        <p className="text-muted-foreground">{postText.series_state({ state: stateOf(series) })}</p>
      )}
      {!live ? null : confirming ? (
        <StopConfirm
          pending={action.isPending && action.variables === 'stop'}
          onConfirm={() => action.mutate('stop', { onSettled: () => setConfirming(false) })}
          onClose={() => setConfirming(false)}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          {series.state === 'paused' ? (
            <Button size="sm" disabled={action.isPending} onClick={() => action.mutate('resume')}>
              {postText.series_resume()}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            disabled={action.isPending}
            onClick={() => setConfirming(true)}
          >
            {postText.series_stop()}
          </Button>
        </div>
      )}
    </section>
  );
}
