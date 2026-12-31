import * as z from 'zod';
import { ThumbnailSchema } from '../../flow/posts/read/dto.ts';
import { RequestWarningsSchema } from '../../records/frozen-content/warnings.ts';

export const COMMENT_STATES = ['new', 'answered', 'done'] as const;
export type CommentState = (typeof COMMENT_STATES)[number];

const Instant = z.iso.datetime();

const LineSchema = z.object({
  id: z.string(),
  own: z.boolean().describe('Whether the channel itself wrote it, as a comment or an answer.'),
  authorName: z.string().nullable(),
  text: z.string(),
  writtenAt: Instant,
  warnings: RequestWarningsSchema.pick({
    hiddenCharacters: true,
    hiddenText: true,
    textDirection: true,
  })
    .nullable()
    .describe(
      "What a reader can't see in the text or its writer's name; null when nothing is hidden.",
    ),
});

export const AudienceCommentSchema = LineSchema.omit({ own: true }).extend({
  version: z.number().int().positive(),
  state: z.enum(COMMENT_STATES),
  changed: z.boolean().describe('Whether its writer changed the text after Kronaut first saw it.'),
  destinationId: z.string(),
  under: LineSchema.nullable().describe('The comment it was written under, while Kronaut has it.'),
  answers: z.array(LineSchema.omit({ own: true, authorName: true })),
});

const READINGS = ['on', 'ended', 'post_gone', 'reconnect'] as const;
export type AudienceReading = (typeof READINGS)[number];

const AudiencePostSchema = z.object({
  destinationId: z.string(),
  accountId: z.string(),
  provider: z.string(),
  accountLabel: z.string(),
  accountHandle: z.string().nullable(),
  url: z.string().nullable(),
  publishedAt: Instant.nullable(),
  lastReadAt: Instant.nullable(),
  reading: z
    .enum(READINGS)
    .describe(
      "Whether Kronaut still reads the comments: `ended` 30 days after publishing, `post_gone` when the network has the post no more, `reconnect` while the channel can't be read. What was read before is emptied within 48 hours.",
    ),
  more: z.boolean().describe('The network has more comments than Kronaut reads.'),
  post: z
    .object({
      id: z.string(),
      excerpt: z.string(),
      thumbnail: ThumbnailSchema.nullable(),
    })
    .nullable()
    .describe('Null when the caller may see this channel but not the whole post.'),
});

export const AudiencePageSchema = z.object({
  items: z.array(AudienceCommentSchema),
  posts: z.array(AudiencePostSchema),
  nextCursor: z.string().nullable(),
});

export type AudienceCommentDto = z.output<typeof AudienceCommentSchema>;
export type AudiencePostDto = z.output<typeof AudiencePostSchema>;
export type AudiencePage = z.output<typeof AudiencePageSchema>;

export const AudienceSummarySchema = z.object({
  new: z.number().int().nonnegative(),
  channels: z.array(
    z.object({
      accountId: z.string(),
      provider: z.string(),
      accountLabel: z.string(),
      reconnect: z.boolean().describe('Reading needs the channel connected again.'),
      livePosts: z.number().int().nonnegative().describe('Posts whose comments are read.'),
      lastReadAt: Instant.nullable(),
    }),
  ),
});

export type AudienceSummary = z.output<typeof AudienceSummarySchema>;
