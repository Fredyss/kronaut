import { BACKGROUNDS, BRAND_IMAGE_CATALOGUE } from '@kronaut/media';
import * as z from 'zod';

const DESCRIPTION_MAX = 1000;
const WORD_MAX = 40;
const WORDS_MAX = 40;
const SAMPLE_MAX = 800;
const SAMPLES_MAX = 5;

const Colour = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const Paragraph = z
  .string()
  .normalize('NFC')
  .regex(/^[^\p{Cc}\p{Cs}]*(\n[^\p{Cc}\p{Cs}]*)*$/u);
const Word = z
  .string()
  .normalize('NFC')
  .max(WORD_MAX)
  .regex(/^[^\p{Cc}\p{Cs}]*$/u);

function idsOf<Id extends string>(entries: readonly { readonly id: Id }[]): [Id, ...Id[]] {
  const [first, ...rest] = entries.map((entry) => entry.id);
  if (first === undefined) throw new Error('an empty catalogue');
  return [first, ...rest];
}

const { layouts, formats, headingFonts, textFonts } = BRAND_IMAGE_CATALOGUE;

export const LayoutSchema = z.enum(idsOf(layouts));
export const FormatSchema = z.enum(idsOf(formats));
export const BackgroundSchema = z.enum(BACKGROUNDS);

const ColoursSchema = z.strictObject({
  main: Colour,
  accent: Colour,
  light: Colour,
  dark: Colour,
});

const LogoIdsSchema = z.strictObject({
  onLight: z.string().nullable(),
  onDark: z.string().nullable(),
});

export const LookSchema = z.strictObject({
  colours: ColoursSchema,
  headingFont: z.enum(idsOf(headingFonts)),
  textFont: z.enum(idsOf(textFonts)),
  logos: LogoIdsSchema,
});

const ToneSchema = z.strictObject({
  description: Paragraph.max(DESCRIPTION_MAX),
  use: z.array(Word).max(WORDS_MAX),
  avoid: z.array(Word).max(WORDS_MAX),
  samples: z.array(Paragraph.max(SAMPLE_MAX)).max(SAMPLES_MAX),
});

export const StyleBody = LookSchema.extend({
  expectedVersion: z.number().int().nonnegative(),
  layouts: z.array(LayoutSchema).min(1).max(layouts.length),
  tone: ToneSchema,
});

export const LogoSchema = z.object({
  id: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  url: z.url(),
});

export const StyleSchema = z.object({
  brandId: z.string(),
  version: z.number().int().positive(),
  updatedAt: z.iso.datetime(),
  colours: ColoursSchema,
  headingFont: z.string(),
  textFont: z.string(),
  logos: z.object({ onLight: LogoSchema.nullable(), onDark: LogoSchema.nullable() }),
  layouts: z.array(z.string()),
  backgrounds: z.array(BackgroundSchema),
  tone: ToneSchema,
});

const FontEntry = z.object({ id: z.string(), name: z.string() });

export const CatalogueSchema = z.object({
  layouts: z.array(
    z.object({
      id: z.string(),
      photo: z.enum(['none', 'optional', 'required']),
      texts: z.array(
        z.object({
          id: z.string(),
          required: z.boolean(),
          maxLength: z.number().int().positive(),
        }),
      ),
    }),
  ),
  formats: z.array(
    z.object({
      id: FormatSchema,
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    }),
  ),
  headingFonts: z.array(FontEntry),
  textFonts: z.array(FontEntry),
});

export type Look = z.output<typeof LookSchema>;
export type Tone = z.output<typeof ToneSchema>;
export type StyleInput = z.output<typeof StyleBody>;

export const CATALOGUE: z.output<typeof CatalogueSchema> = {
  ...BRAND_IMAGE_CATALOGUE,
  layouts: layouts.map(({ id, photo, texts }) => ({
    id,
    photo,
    texts: texts.map((text) => ({ id: text.id, required: text.required, maxLength: text.max })),
  })),
  formats: [...formats],
  headingFonts: [...headingFonts],
  textFonts: [...textFonts],
};
