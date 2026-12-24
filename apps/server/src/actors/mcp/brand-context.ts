import { storedDoc, toPlainText } from '@kronaut/compose';
import * as z from 'zod';
import type { RouteReply } from '../../base/http/request.ts';
import { BRAND_PARTS, type BrandContextResult } from './results.ts';
import type { Invoke, ToolArgs } from './tool.ts';
import { untrusted } from './untrusted.ts';

type Part = (typeof BRAND_PARTS)[number];

const PART_ROUTES: Readonly<Record<Part, string>> = {
  channels: 'channels.list',
  savedTexts: 'saved_texts.list',
  styles: 'brands.styles',
};

const UNGRANTED: ReadonlySet<string> = new Set(['scope_missing', 'not_permitted']);

const Denial = z.object({
  error: z.object({
    code: z.literal('forbidden'),
    details: z.array(z.object({ code: z.string() })),
  }),
});

const Brands = z.object({
  items: z.array(z.object({ id: z.string(), name: z.string(), archivedAt: z.string().nullable() })),
});
const Channels = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      provider: z.string(),
      displayName: z.string(),
      brandId: z.string().nullable(),
      signature: z.object({ id: z.string() }).nullable(),
    }),
  ),
});
const SavedTexts = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      doc: z.record(z.string(), z.unknown()),
      channelCount: z.number(),
    }),
  ),
});

const Tone = z.object({
  description: z.string(),
  use: z.array(z.string()),
  avoid: z.array(z.string()),
  samples: z.array(z.string()),
});
const Styles = z.object({
  items: z.array(
    z.object({
      brandId: z.string(),
      colours: z.object({
        main: z.string(),
        accent: z.string(),
        light: z.string(),
        dark: z.string(),
      }),
      headingFont: z.string(),
      textFont: z.string(),
      layouts: z.array(z.string()),
      backgrounds: z.array(z.string()),
      tone: Tone,
    }),
  ),
  catalogue: z.object({
    layouts: z.array(
      z.object({
        id: z.string(),
        photo: z.string(),
        texts: z.array(z.object({ id: z.string(), required: z.boolean(), maxLength: z.number() })),
      }),
    ),
    formats: z.array(z.object({ id: z.string(), width: z.number(), height: z.number() })),
  }),
});

type Channel = z.output<typeof Channels>['items'][number];
type BrandStyles = z.output<typeof Styles>;
type SavedText = z.output<typeof SavedTexts>['items'][number];

function ungranted(reply: RouteReply): boolean {
  if (reply.status !== 403) return false;
  const denial = Denial.safeParse(reply.body);
  return denial.success && denial.data.error.details.some((d) => UNGRANTED.has(d.code));
}

const NO_ARGS: ToolArgs = {
  params: {},
  query: undefined,
  body: undefined,
  idempotencyKey: undefined,
};

export async function gatherBrandContext(invoke: Invoke): Promise<RouteReply> {
  const brands = await invoke('brands.list', NO_ARGS);
  if (brands.status >= 400) return brands;
  const body: Record<string, unknown> = { brands: brands.body };
  const omitted: Part[] = [];
  for (const part of BRAND_PARTS) {
    const reply = await invoke(PART_ROUTES[part], NO_ARGS);
    if (ungranted(reply)) omitted.push(part);
    else if (reply.status >= 400) return reply;
    else body[part] = reply.body;
  }
  return { status: 200, body: { ...body, omitted }, replayed: false };
}

function plain(saved: SavedText) {
  return untrusted('post', toPlainText(storedDoc(saved.doc)));
}

function signaturesOf(groupChannels: readonly Channel[], savedTexts: readonly SavedText[]) {
  return savedTexts.flatMap((saved) => {
    const channelIds = groupChannels
      .filter((channel) => channel.signature?.id === saved.id)
      .map((channel) => channel.id);
    return channelIds.length === 0 ? [] : [{ id: saved.id, text: plain(saved), channelIds }];
  });
}

// Below the limit of a tool result, so that many tones never take the channels down with them.
const RESULT_MAX_BYTES = 480 * 1024;

function styleOf(styles: BrandStyles | undefined, brandId: string) {
  const found = styles?.items.find((style) => style.brandId === brandId);
  if (found === undefined) return {};
  const { brandId: _, tone, ...look } = found;
  return {
    style: {
      ...look,
      tone: {
        description: untrusted('brand', tone.description),
        use: untrusted('brand', tone.use.join('\n')),
        avoid: untrusted('brand', tone.avoid.join('\n')),
        samples: tone.samples.map((text) => untrusted('brand', text)),
      },
    },
  };
}

interface Parts {
  readonly channels: readonly Channel[] | null;
  readonly savedTexts: readonly SavedText[] | null;
}

function group(parts: Parts, brandId: string | null) {
  const own = parts.channels?.filter((channel) => channel.brandId === brandId) ?? null;
  if (own === null) return {};
  return {
    channels: own.map((c) => ({
      id: c.id,
      provider: c.provider,
      displayName: untrusted('provider', c.displayName),
    })),
    ...(parts.savedTexts === null ? {} : { signatures: signaturesOf(own, parts.savedTexts) }),
  };
}

type Context = z.input<typeof BrandContextResult>;

function fits(context: Context): boolean {
  return Buffer.byteLength(JSON.stringify(context)) <= RESULT_MAX_BYTES;
}

function withoutStyles({ imageOptions: _, brands, omitted, ...rest }: Context): Context {
  const plainBrands = brands.map(({ style: __, ...brand }) => brand);
  return { ...rest, brands: plainBrands, omitted: [...omitted, 'styles'] };
}

export function brandContext(body: unknown): Context {
  const gathered = z
    .object({
      brands: Brands,
      channels: Channels.optional(),
      savedTexts: SavedTexts.optional(),
      styles: Styles.optional(),
      omitted: z.array(z.enum(BRAND_PARTS)),
    })
    .parse(body);
  const parts: Parts = {
    channels: gathered.channels?.items ?? null,
    savedTexts: gathered.savedTexts?.items ?? null,
  };
  const { styles } = gathered;
  const context: Context = {
    brands: gathered.brands.items.map((brand) => ({
      id: brand.id,
      name: brand.name,
      archived: brand.archivedAt !== null,
      ...group(parts, brand.id),
      ...(brand.archivedAt === null ? styleOf(styles, brand.id) : {}),
    })),
    ...(styles === undefined ? {} : { imageOptions: styles.catalogue }),
    unbranded: group(parts, null),
    ...(parts.savedTexts === null
      ? {}
      : {
          templates: parts.savedTexts
            .filter((saved) => saved.channelCount === 0)
            .map((saved) => ({ id: saved.id, text: plain(saved) })),
        }),
    omitted: gathered.omitted,
  };
  return styles === undefined || fits(context) ? context : withoutStyles(context);
}
