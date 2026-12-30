import * as z from 'zod';
import { UntrustedText } from './untrusted.ts';

const Text = z.string();
const Maybe = z.string().nullable();
const Version = z.number().int();

const DestinationStatus = z.object({
  id: Text,
  accountId: Text,
  provider: Text,
  publishType: Text,
  state: Text,
  stateReason: Maybe,
  scheduledAt: Maybe,
  publishedAt: Maybe,
  nextPartAt: Maybe,
  coverResult: z
    .object({
      state: Text,
      reason: Maybe,
      waitsFor: Maybe,
      maybeSet: z.boolean(),
      stopping: z.boolean(),
      until: Text,
    })
    .nullable(),
  remoteUrl: Maybe,
  lastErrorCode: Maybe,
});

export const PostStatusResult = z.object({
  id: Text,
  version: Version,
  title: UntrustedText.nullable(),
  publishSummary: Text,
  scheduleMode: Text,
  scheduleLocal: Maybe,
  scheduleTz: Maybe,
  approval: z.object({ requestId: Text, state: Text, postVersion: Version }).nullable(),
  destinations: z.array(DestinationStatus),
});

const Issue = z.object({ path: Text, code: Text });

export const ValidationResult = z.object({
  postId: Text,
  version: Version,
  valid: z.boolean(),
  issues: z.array(Issue),
});

export const PreviewItem = z.object({
  role: Text,
  text: UntrustedText,
  mediaCount: z.number().int(),
  delayMinutes: z.number().int().nullable(),
});

export const PreviewDestination = z.object({
  id: Text,
  accountId: Text,
  provider: Text,
  publishType: Text,
  items: z.array(PreviewItem),
});

export const PreviewResult = z.object({
  postId: Text,
  version: Version,
  issues: z.array(Issue),
  destinations: z.array(PreviewDestination),
});

export const MediaImportResult = z.object({
  id: Text,
  state: Text,
  error: Maybe,
  media: z.object({ id: Text, kind: Text, state: Text, mime: Maybe }).nullable(),
});

const BrandChannel = z.object({ id: Text, provider: Text, displayName: UntrustedText });

export const BRAND_PARTS = ['channels', 'savedTexts', 'styles'] as const;

const Signature = z.object({ id: Text, text: UntrustedText, channelIds: z.array(Text) });
const Template = z.object({ id: Text, text: UntrustedText });

const ChannelGroup = z.object({
  channels: z.array(BrandChannel).optional(),
  signatures: z.array(Signature).optional(),
});

const BrandStyle = z.object({
  colours: z.object({ main: Text, accent: Text, light: Text, dark: Text }),
  headingFont: Text,
  textFont: Text,
  layouts: z.array(Text),
  backgrounds: z.array(Text),
  tone: z.object({
    description: UntrustedText,
    use: UntrustedText,
    avoid: UntrustedText,
    samples: z.array(UntrustedText),
  }),
});

const ImageOptions = z.object({
  layouts: z.array(
    z.object({
      id: Text,
      photo: Text,
      texts: z.array(z.object({ id: Text, required: z.boolean(), maxLength: z.number().int() })),
    }),
  ),
  formats: z.array(z.object({ id: Text, width: z.number().int(), height: z.number().int() })),
});

export const BrandContextResult = z.object({
  brands: z.array(
    ChannelGroup.extend({
      id: Text,
      name: Text,
      archived: z.boolean(),
      style: BrandStyle.optional(),
    }),
  ),
  imageOptions: ImageOptions.optional(),
  unbranded: ChannelGroup,
  templates: z.array(Template).optional(),
  omitted: z.array(z.enum(BRAND_PARTS)),
});

export const MadeImageResult = z.object({
  id: Text,
  kind: Text,
  state: Text,
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  aiGenerated: z.boolean(),
});
