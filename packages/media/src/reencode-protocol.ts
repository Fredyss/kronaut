export type ReencodeFormat = 'jpeg' | 'png' | 'webp';
export type ReencodeErrorKind = 'undecodable' | 'too_many_pixels' | 'too_large';

export const MEDIA_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const MEDIA_IMAGE_MAX_PIXELS = 50_000_000;

export interface ReencodedImage {
  readonly bytes: Uint8Array;
  readonly width: number;
  readonly height: number;
}

export interface ReencodeJob {
  readonly bytes: Uint8Array;
  readonly format: ReencodeFormat;
  readonly maxBytes: number;
}

export type ReencodeReply =
  | {
      readonly ok: true;
      readonly bytes: Uint8Array<ArrayBuffer>;
      readonly width: number;
      readonly height: number;
    }
  | { readonly ok: false; readonly kind: ReencodeErrorKind; readonly message: string };
