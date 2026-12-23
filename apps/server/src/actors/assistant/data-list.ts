export const AI_COMPANY = 'anthropic';

// A change to what any kind sends, not only to this list, raises the version: every workspace then opts in again.
export const DATA_VERSION = 1;

interface TextLimit {
  readonly counting: string;
  readonly max: number;
}

interface DataByKind {
  readonly brief: string;
  readonly rewrite_text: string;
  readonly brand: {
    readonly name: string;
    readonly language: string | null;
    readonly website: string | null;
    readonly approved_domains: readonly string[];
  };
  readonly channels: readonly {
    readonly number: number;
    readonly name: string;
    readonly network: string;
    readonly text_limits: readonly { readonly post_type: string; readonly limits: TextLimit[] }[];
    readonly signature: string | null;
  }[];
  readonly free_times: readonly {
    readonly number: number;
    readonly at: string;
    readonly channels: readonly number[];
  }[];
  readonly recent_posts: readonly string[];
  readonly images: readonly { readonly number: number }[];
}

export const DATA_KINDS = [
  'brief',
  'rewrite_text',
  'brand',
  'channels',
  'free_times',
  'recent_posts',
  'images',
] as const satisfies readonly (keyof DataByKind)[];

// Picked by the list, so a kind that the settings page doesn't name can't be sent.
type Listed = Pick<DataByKind, (typeof DATA_KINDS)[number]>;

export type Material = Partial<Omit<Listed, 'brief'>>;

export interface Sent {
  readonly request: (Pick<Listed, 'brief'> & { readonly posts: number }) | { readonly channel: 1 };
  readonly material: Material;
}
