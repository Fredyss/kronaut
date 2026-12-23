export type ReencodeFormat = 'jpeg' | 'png' | 'webp';
export type ReencodeErrorKind = 'undecodable' | 'too_many_pixels';

export const MEDIA_IMAGE_MAX_PIXELS = 50_000_000;

export interface ReencodedImage {
  readonly bytes: Uint8Array;
  readonly width: number;
  readonly height: number;
}

export interface ReencodeShape {
  readonly maxSide?: number;
  readonly firstFrameOnly?: boolean;
}

export interface ReencodeJob extends ReencodeShape {
  readonly bytes: Uint8Array;
  readonly format: ReencodeFormat;
}

export type ReencodeReply =
  | {
      readonly ok: true;
      readonly bytes: Uint8Array<ArrayBuffer>;
      readonly width: number;
      readonly height: number;
    }
  | { readonly ok: false; readonly kind: ReencodeErrorKind; readonly message: string };
