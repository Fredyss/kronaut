import { contentWarnings, type KnownReferences, unknownReferences } from '@kronaut/compose';
import * as z from 'zod';
import { RequestWarningsSchema } from '../../records/frozen-content/warnings.ts';
import type { Context, Offered } from './context/gather.ts';
import type { FailureReason } from './model/model.ts';
import { type Question, TEXT_MAX } from './question.ts';

const ALT_TEXT_MAX = 1_500;

const FAILURES = [
  'declined',
  'unusable',
  'too_much',
  'image',
  'busy',
  'not_working',
] as const satisfies readonly FailureReason[];

const WarningsSchema = RequestWarningsSchema.omit({ complete: true }).extend({
  unknownLinks: z
    .array(z.string())
    .describe('Links that neither the person wrote nor the brand is known for.'),
  unknownContacts: z
    .array(z.string())
    .describe('Email addresses, phone numbers and mentions that the person did not write.'),
});

const ProposalSchema = z.object({
  text: z.string(),
  channelTexts: z.array(z.object({ channelId: z.string(), text: z.string() })),
  altTexts: z.array(z.object({ mediaId: z.string(), altText: z.string() })),
  suggestedAt: z.iso.datetime().nullable(),
  warnings: WarningsSchema,
});

export const AnswerSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('proposed'), proposals: z.array(ProposalSchema) }),
  z.object({ status: z.literal('failed'), reason: z.enum(FAILURES) }),
]);

export type Answer = z.output<typeof AnswerSchema>;
type Proposal = z.output<typeof ProposalSchema>;

// Postgres stores neither a NUL nor half a surrogate pair, so a text with one can't be kept or shown.
function text(max: number) {
  return z
    .string()
    .refine((value) => value.isWellFormed() && !value.includes('\0'))
    .transform((value) => value.replaceAll(/\r\n?/g, '\n').normalize('NFC').trim())
    .pipe(z.string().min(1).max(max));
}

function numbered(count: number) {
  return z.number().int().min(1).max(count);
}

function distinct(numbers: readonly number[]): boolean {
  return new Set(numbers).size === numbers.length;
}

function briefSchema({ posts, channelIds, mediaIds, times }: Offered) {
  return z.strictObject({
    posts: z
      .array(
        z.strictObject({
          text: text(TEXT_MAX),
          channel_texts: z
            .array(z.strictObject({ channel: numbered(channelIds.length), text: text(TEXT_MAX) }))
            .refine((texts) => distinct(texts.map(({ channel }) => channel))),
          alt_texts: z
            .array(
              z.strictObject({ image: numbered(mediaIds.length), alt_text: text(ALT_TEXT_MAX) }),
            )
            .refine((texts) => distinct(texts.map(({ image }) => image))),
          time: numbered(times.length).nullable(),
        }),
      )
      .min(1)
      .max(posts),
  });
}

const RewriteSchema = z.strictObject({ text: text(TEXT_MAX) });

function warned(proposal: Omit<Proposal, 'warnings'>, known: KnownReferences): Proposal {
  const texts = [
    proposal.text,
    ...proposal.channelTexts.map((own) => own.text),
    ...proposal.altTexts.map(({ altText }) => altText),
  ];
  const { links, contacts } = unknownReferences(texts, known);
  const warnings = {
    ...contentWarnings([texts]),
    unknownLinks: links,
    unknownContacts: contacts,
  };
  return { ...proposal, warnings };
}

function nth<T>(list: readonly T[], number: number): T {
  const entry = list[number - 1];
  if (entry === undefined) throw new Error('a number outside the list passed the schema');
  return entry;
}

function proposalsFrom(kind: Question['kind'], offered: Offered, raw: unknown) {
  if (kind === 'rewrite') {
    const parsed = RewriteSchema.safeParse(raw);
    if (!parsed.success) return null;
    return [{ text: parsed.data.text, channelTexts: [], altTexts: [], suggestedAt: null }];
  }
  const parsed = briefSchema(offered).safeParse(raw);
  if (!parsed.success) return null;
  return parsed.data.posts.map((post) => ({
    text: post.text,
    channelTexts: post.channel_texts.map((own) => ({
      channelId: nth(offered.channelIds, own.channel),
      text: own.text,
    })),
    altTexts: post.alt_texts.map(({ image, alt_text }) => ({
      mediaId: nth(offered.mediaIds, image),
      altText: alt_text,
    })),
    suggestedAt: post.time === null ? null : nth(offered.times, post.time).toString(),
  }));
}

export function readAnswer(
  kind: Question['kind'],
  { offered, known }: Pick<Context, 'offered' | 'known'>,
  raw: unknown,
): Answer | null {
  const proposals = proposalsFrom(kind, offered, raw);
  if (proposals === null) return null;
  return { status: 'proposed', proposals: proposals.map((proposal) => warned(proposal, known)) };
}
