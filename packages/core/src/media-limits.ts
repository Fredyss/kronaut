export interface Ratio {
  readonly width: number;
  readonly height: number;
}

export interface ImageLimits {
  readonly mimes: readonly string[];
  readonly maxBytes: number;
  readonly minWidth?: number;
  readonly maxWidth?: number;
  readonly maxWidthPlusHeight?: number;
  readonly minAspect?: Ratio;
  readonly maxAspect?: Ratio;
}

export interface CoverLimits {
  readonly mimes: readonly string[];
  readonly maxBytes: number;
  // The middle parts of the picture that the network shows, the main one first; empty when it shows all of it.
  readonly shows: readonly Ratio[];
}

export interface VideoLimits {
  readonly mimes: readonly string[];
  readonly maxBytes: number;
  readonly minDurationMs: number;
  readonly maxDurationMs: number;
  readonly minWidth?: number;
  readonly minHeight?: number;
  readonly minAspect?: Ratio;
  readonly maxAspect?: Ratio;
  readonly maxFrameRate?: number;
  readonly maxPixels?: number;
  // Missing where Kronaut sends no cover to the network.
  readonly cover?: CoverLimits;
}

export type AltTextCounting = 'graphemes' | 'code-points' | 'utf16';

export interface MediaLimits {
  readonly minCount: number;
  readonly maxCount: number;
  readonly maxVideos?: number;
  readonly image?: ImageLimits;
  readonly video?: VideoLimits;
  readonly mixed: boolean;
  readonly distinctFiles?: boolean;
  readonly altText: {
    readonly supported: boolean;
    readonly required: boolean;
    readonly maxLength: number;
    readonly counting?: AltTextCounting;
  };
  readonly aiLabel: boolean;
  readonly maxTotalBytes?: number;
}
