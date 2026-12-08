import { Link } from '@tanstack/react-router';
import { useFormat, useNumberFormat } from '../../base/locale/format.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { m as text } from '../../i18n/analytics.ts';
import type { Channel } from '../../records/channels/queries.ts';
import type { Summary } from './derive.ts';
import { Value } from './value.tsx';

interface TopPostsProps {
  readonly posts: Summary['topPosts'];
  readonly names: ReadonlyMap<string, Channel>;
  readonly provider: ReadonlyMap<string, string>;
}

export function TopPosts({ posts, names, provider }: TopPostsProps) {
  const number = useNumberFormat();
  const when = useFormat(null);
  if (posts.length === 0) return null;
  return (
    <section className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <h2 className="font-medium">{text.stats_top_title()}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 pr-3 font-normal">{text.stats_post()}</th>
              <th className="py-1 pr-3 font-normal">{text.stats_channel()}</th>
              <th className="py-1 pr-3 font-normal">{text.stats_published_at()}</th>
              <th className="py-1 pr-3 text-right font-normal">{text.stats_engagements()}</th>
              <th className="py-1 text-right font-normal">{text.stats_views()}</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.destinationId} className="border-t">
                <td className="max-w-xs py-2 pr-3">
                  <Link
                    to="/posts/$postId"
                    params={{ postId: post.postId }}
                    className="line-clamp-2 underline-offset-4 hover:underline"
                  >
                    {post.excerpt === null || post.excerpt === ''
                      ? text.stats_open_post()
                      : post.excerpt}
                  </Link>
                </td>
                <td className="py-2 pr-3">
                  {names.get(post.channelId)?.displayName ??
                    providerUi(provider.get(post.channelId) ?? '').name()}
                </td>
                <td className="whitespace-nowrap py-2 pr-3">{when(post.publishedAt)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">
                  <Value value={post.engagements} format={number} />
                </td>
                <td className="py-2 text-right tabular-nums">
                  <Value value={post.views} format={number} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
