import type { BrandStyle, Catalogue, Logo } from './styles.ts';

export const LOGO: Logo = {
  id: 'brand_logo_a',
  width: 400,
  height: 100,
  url: 'https://media.kronaut.test/logo?exp=1&sig=x',
};

export const CATALOGUE: Catalogue = {
  layouts: [
    {
      id: 'headline',
      photo: 'optional',
      texts: [
        { id: 'headline', required: true, maxLength: 120 },
        { id: 'text', required: false, maxLength: 180 },
      ],
    },
    {
      id: 'photo',
      photo: 'required',
      texts: [{ id: 'headline', required: true, maxLength: 90 }],
    },
  ],
  formats: [
    { id: 'square', width: 1080, height: 1080 },
    { id: 'portrait', width: 1080, height: 1350 },
  ],
  headingFonts: [
    { id: 'geist', name: 'Geist' },
    { id: 'syne', name: 'Syne' },
  ],
  textFonts: [{ id: 'inter', name: 'Inter' }],
};

export const STYLE: BrandStyle = {
  brandId: 'brand_a',
  version: 3,
  updatedAt: '2026-10-20T08:00:00.000Z',
  colours: { main: '#1F3D2B', accent: '#E4502E', light: '#F4EFE6', dark: '#111111' },
  headingFont: 'syne',
  textFont: 'inter',
  logos: { onLight: LOGO, onDark: null },
  layouts: ['headline', 'photo'],
  backgrounds: ['main', 'light', 'dark'],
  tone: { description: 'Short.', use: ['warm', 'slow'], avoid: ['cheap'], samples: ['A\nB'] },
};

export const PICTURE = { dataBase64: 'AAAA', width: 1080, height: 1350 };

export function refusal(status: number, code: string, detail?: object): Response {
  const details = detail === undefined ? {} : { details: [detail] };
  return Response.json({ error: { code, message: '', ...details } }, { status });
}
