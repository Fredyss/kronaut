export interface HeadingFont {
  readonly id: string;
  readonly name: string;
  readonly file: string;
  readonly leading: number;
  readonly tracking: number;
  readonly capitals: boolean;
}

export interface TextFont {
  readonly id: string;
  readonly name: string;
  readonly regular: string;
  readonly strong: string;
}

export const HEADING_FONTS = [
  {
    id: 'geist',
    name: 'Geist',
    file: 'Geist_600SemiBold.ttf',
    leading: 0.96,
    tracking: -0.05,
    capitals: false,
  },
  {
    id: 'archivo',
    name: 'Archivo',
    file: 'Archivo_800ExtraBold.ttf',
    leading: 0.92,
    tracking: -0.045,
    capitals: false,
  },
  {
    id: 'anton',
    name: 'Anton',
    file: 'Anton_400Regular.ttf',
    leading: 1.0,
    tracking: -0.012,
    capitals: true,
  },
  {
    id: 'bricolage-grotesque',
    name: 'Bricolage Grotesque',
    file: 'BricolageGrotesque_800ExtraBold.ttf',
    leading: 0.9,
    tracking: -0.045,
    capitals: false,
  },
  {
    id: 'space-grotesk',
    name: 'Space Grotesk',
    file: 'SpaceGrotesk_700Bold.ttf',
    leading: 0.94,
    tracking: -0.05,
    capitals: false,
  },
  {
    id: 'syne',
    name: 'Syne',
    file: 'Syne_800ExtraBold.ttf',
    leading: 0.96,
    tracking: -0.04,
    capitals: false,
  },
  {
    id: 'unbounded',
    name: 'Unbounded',
    file: 'Unbounded_700Bold.ttf',
    leading: 1.02,
    tracking: -0.06,
    capitals: false,
  },
  {
    id: 'fraunces',
    name: 'Fraunces',
    file: 'Fraunces_600SemiBold.ttf',
    leading: 0.94,
    tracking: -0.045,
    capitals: false,
  },
  {
    id: 'instrument-serif',
    name: 'Instrument Serif',
    file: 'InstrumentSerif_400Regular.ttf',
    leading: 0.9,
    tracking: -0.035,
    capitals: false,
  },
] as const satisfies readonly HeadingFont[];

export const TEXT_FONTS = [
  { id: 'inter', name: 'Inter', regular: 'Inter_400Regular.ttf', strong: 'Inter_600SemiBold.ttf' },
  { id: 'geist', name: 'Geist', regular: 'Geist_400Regular.ttf', strong: 'Geist_600SemiBold.ttf' },
  {
    id: 'dm-sans',
    name: 'DM Sans',
    regular: 'DMSans_400Regular.ttf',
    strong: 'DMSans_600SemiBold.ttf',
  },
  {
    id: 'space-grotesk',
    name: 'Space Grotesk',
    regular: 'SpaceGrotesk_400Regular.ttf',
    strong: 'SpaceGrotesk_700Bold.ttf',
  },
  {
    id: 'source-serif-4',
    name: 'Source Serif 4',
    regular: 'SourceSerif4_400Regular.ttf',
    strong: 'SourceSerif4_600SemiBold.ttf',
  },
] as const satisfies readonly TextFont[];

export type HeadingFontId = (typeof HEADING_FONTS)[number]['id'];
export type TextFontId = (typeof TEXT_FONTS)[number]['id'];
