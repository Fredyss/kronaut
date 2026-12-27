import * as z from 'zod';
import {
  BackgroundSchema,
  FormatSchema,
  LayoutSchema,
  LookSchema,
} from '../../../steps/brands/style/dto.ts';

const TEXT_MAX = 1000;
const TEXTS_MAX = 10;

const Texts = z
  .record(z.string().max(40), z.string().max(TEXT_MAX))
  .refine((texts) => Object.keys(texts).length <= TEXTS_MAX);

const Content = z.strictObject({
  brandId: z.string(),
  layout: LayoutSchema.describe("One of the brand's layouts."),
  format: FormatSchema,
  background: BackgroundSchema.optional().describe(
    "Which of the brand's colours is behind the text; the first readable one of main, accent, light and dark when left out.",
  ),
  texts: Texts.describe('The texts of the layout by their id.'),
  photoId: z.string().optional().describe('An image from the media library.'),
});

export const ImageBody = Content.extend({
  basedOn: z
    .string()
    .optional()
    .describe('The brand image this one was made from, so it keeps who wrote its words.'),
});

export const PreviewBody = Content.extend({ look: LookSchema.optional() });

export const PreviewSchema = z.object({
  dataBase64: z.base64(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const NoteSchema = z.object({
  mediaId: z.string(),
  brandId: z.string(),
  styleVersion: z.number().int().positive(),
  layout: z.string(),
  layoutVersion: z.number().int().positive(),
  format: z.string(),
  background: BackgroundSchema,
  texts: z.record(z.string(), z.string()),
  photoId: z.string().nullable(),
  agentWords: z.boolean(),
});

export type ImageContent = z.output<typeof Content>;
