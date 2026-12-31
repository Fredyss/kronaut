import { Button, Label, Textarea } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useEffect, useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode } from '../../base/api/errors.ts';
import { useLocale } from '../../base/locale/context.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { formatDuration } from '../../composer/compose/media/video-text.ts';
import { m as mediaText } from '../../i18n/media.ts';
import type { LibraryAsset } from '../../records/media/library.ts';
import { NetworkLink } from '../../records/posts/network-link.tsx';
import { summaryLabel } from '../../records/posts/summary.ts';
import { formatBytes, kindLabel } from './format.ts';
import { type UsagePost, usageQuery } from './queries.ts';
import { AiBadge } from './tile.tsx';
import type { AssetActions } from './use-asset-actions.ts';

const ALT_TEXT_MAX = 1500;

interface SectionProps {
  readonly asset: LibraryAsset;
  readonly actions: AssetActions;
}

export function Details({ asset }: { readonly asset: LibraryAsset }) {
  const { locale } = useLocale();
  const format = useFormat(null);
  const number = new Intl.NumberFormat(locale);
  const rows: [string, string][] = [[mediaText.media_type(), asset.mime ?? kindLabel(asset)]];
  if (asset.bytes !== null && asset.original !== 'cleared') {
    rows.push([mediaText.media_size(), formatBytes(asset.bytes, locale)]);
  }
  if (asset.width !== null && asset.height !== null) {
    const width = number.format(asset.width);
    const height = number.format(asset.height);
    rows.push([mediaText.media_dimensions(), mediaText.media_dimensions_value({ width, height })]);
  }
  if (asset.durationMs !== null) {
    rows.push([mediaText.media_duration(), formatDuration(asset.durationMs, locale)]);
  }
  rows.push([mediaText.media_uploaded(), format(asset.createdAt)]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="text-muted-foreground">{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface AltTextFormProps extends SectionProps {
  onUnsaved(unsaved: boolean): void;
}

const asStored = (altText: string) => altText.normalize('NFC').trim();

export function AltTextForm({ asset, actions, onUnsaved }: AltTextFormProps) {
  const stored = asset.altText ?? '';
  const [draft, setDraft] = useState<string | null>(null);
  const [seen, setSeen] = useState(stored);
  const [sent, setSent] = useState<string | null>(null);
  if (stored !== seen) {
    setSeen(stored);
    // Nothing typed is lost: the words are stored now, or they were no change to begin with. Words
    // typed back during the form's own save are a change.
    const unchanged = draft !== null && asStored(draft) === asStored(seen) && stored !== sent;
    if (draft === stored || unchanged) setDraft(null);
  }
  const value = draft ?? stored;
  const unsaved = actions.savingAlt || asStored(value) !== asStored(stored);
  useEffect(() => onUnsaved(unsaved), [unsaved, onUnsaved]);
  const id = useId();
  const hintId = useId();
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const text = asStored(value);
        setDraft(text);
        setSent(text);
        actions.alt.mutate(text);
      }}
    >
      <Label htmlFor={id}>{mediaText.media_alt_label()}</Label>
      <Textarea
        id={id}
        value={value}
        maxLength={ALT_TEXT_MAX}
        rows={3}
        aria-describedby={hintId}
        onChange={(event) => setDraft(event.currentTarget.value)}
      />
      <p id={hintId} className="text-muted-foreground text-xs">
        {mediaText.media_alt_hint({ count: ALT_TEXT_MAX })}
      </p>
      <Button
        type="submit"
        size="sm"
        className="self-start"
        disabled={actions.savingAlt || !unsaved}
      >
        {mediaText.media_alt_save()}
      </Button>
    </form>
  );
}

export function AiLabel({ asset, actions }: SectionProps) {
  if (!asset.aiGenerated) return null;
  const refused = actions.clearAi.isError && errorCode(actions.clearAi.error) === 'conflict';
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <AiBadge />
        <Button
          size="sm"
          variant="outline"
          disabled={actions.clearAi.isPending}
          onClick={() => actions.clearAi.mutate()}
        >
          {mediaText.media_ai_remove()}
        </Button>
      </div>
      {refused ? (
        <p role="alert" className="text-destructive text-sm">
          {mediaText.media_ai_locked()}
        </p>
      ) : null}
    </div>
  );
}

function UsageRow({ post }: { readonly post: UsagePost }) {
  const format = useFormat(null);
  const label =
    post.title ?? (post.excerpt === '' ? mediaText.media_usage_untitled() : post.excerpt);
  return (
    <li className="flex flex-col">
      <Link
        to="/posts/$postId"
        params={{ postId: post.postId }}
        className="truncate font-medium underline-offset-4 hover:underline"
      >
        {label}
      </Link>
      <span className="text-muted-foreground text-xs">
        {summaryLabel(post.publishSummary)}
        {post.scheduledAt === null
          ? null
          : ` · ${mediaText.media_usage_scheduled({ when: format(post.scheduledAt) })}`}
      </span>
      {post.links.map(({ provider, url }) => (
        <NetworkLink
          key={url}
          provider={provider}
          url={url}
          className="self-start text-xs underline underline-offset-4"
        />
      ))}
    </li>
  );
}

export function Usage({ workspaceId, mediaId }: { workspaceId: string; mediaId: string }) {
  const client = useApiClient();
  const usage = useQuery(usageQuery(client, workspaceId, mediaId));
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-medium text-sm">{mediaText.media_usage_title()}</h3>
      {usage.isError ? <p className="text-destructive text-sm">{m.error_generic()}</p> : null}
      {usage.data === undefined ? null : usage.data.length === 0 ? (
        <p className="text-muted-foreground text-sm">{mediaText.media_usage_none()}</p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm">
          {usage.data.map((post) => (
            <UsageRow key={post.postId} post={post} />
          ))}
        </ul>
      )}
    </section>
  );
}
