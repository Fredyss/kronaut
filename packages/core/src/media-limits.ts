export interface Ratio {
  readonly width: number;
  readonly height: number;
}

export interface ImageLimits {
  readonly mimes: readonly string[];
  readonly maxBytes: number;
  readonly minWidth?: number;
  readonly maxWidth?: number;
  readonly minAspect?: Ratio;
  readonly maxAspect?: Ratio;
}

export interface CoverLimits {
  readonly mimes: readonly string[];
  readonly maxBytes: number;
  // The middle parts of the picture that the network shows, the main one first; empty when it shows all of it.
  readonly shows: readonly Ratio[];
  // The same for a video that isn't wider than high and no longer than this, where the network shows it in another way.
  readonly tall?: { readonly maxDurationMs: number; readonly shows: readonly Ratio[] };
  // The network takes the picture only once the video is live and processed.
  readonly afterwards?: true;
}

export interface VideoLimits {
  readonly mimes: readonly string[];
  readonly maxBytes: number;
  readonly minDurationMs: number;
  readonly maxDurationMs: number;
  readonly minAspect?: Ratio;
  readonly maxAspect?: Ratio;
  readonly maxFrameRate?: number;
  readonly maxPixels?: number;
  // Missing where Kronaut sends no cover to the network.
  readonly cover?: CoverLimits;
}

export interface MediaLimits {
  readonly minCount: number;
  readonly maxCount: number;
  readonly image?: ImageLimits;
  readonly video?: VideoLimits;
  readonly mixed: boolean;
  readonly altText: {
    readonly supported: boolean;
    readonly required: boolean;
    readonly maxLength: number;
  };
  readonly aiLabel: boolean;
  readonly maxTotalBytes?: number;
}
