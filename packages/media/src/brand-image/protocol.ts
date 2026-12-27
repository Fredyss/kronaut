import type { Format, LayoutProblem, LogoSide } from './page.ts';
import type { Background, BrandColours } from './palette.ts';

export type BrandImageProblem =
  | LayoutProblem
  | { readonly kind: 'layout_unknown' }
  | { readonly kind: 'photo_required' }
  | { readonly kind: 'photo_not_used' }
  | { readonly kind: 'photo_unreadable' };

export interface BrandLook {
  readonly colours: BrandColours;
  readonly headingFont: string;
  readonly textFont: string;
  readonly logos: Partial<Record<LogoSide, Uint8Array>>;
}

export interface BrandImageRequest {
  readonly layout: string;
  readonly format: Format;
  readonly background?: Background | undefined;
  readonly texts: Readonly<Record<string, string>>;
  readonly look: BrandLook;
  readonly photo: Uint8Array | null;
  readonly sketch?: boolean;
}

export interface BrandImageJob extends BrandImageRequest {
  readonly background: Background;
}

export interface DrawnImage {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly width: number;
  readonly height: number;
}

export interface BrandImage extends DrawnImage {
  readonly texts: Readonly<Record<string, string>>;
  readonly background: Background;
  readonly layoutVersion: number;
}

export type BrandImageReply =
  | ({ readonly ok: true } & DrawnImage)
  | { readonly ok: false; readonly problem: BrandImageProblem | 'late' };

export type LogoErrorKind =
  | 'unsupported'
  | 'undecodable'
  | 'too_many_pixels'
  | 'empty'
  | 'too_narrow';

export type LogoReply =
  | ({ readonly ok: true } & DrawnImage)
  | { readonly ok: false; readonly kind: LogoErrorKind };
