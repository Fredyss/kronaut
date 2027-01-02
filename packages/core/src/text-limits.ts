export type TextCounting =
  'x-weighted' | 'mastodon' | 'threads' | 'graphemes' | 'utf16' | 'utf8-bytes';

export interface TextLimit {
  readonly counting: TextCounting;
  readonly max: number;
  readonly urlWeight?: number;
}

export interface TextRules {
  readonly text: readonly TextLimit[];
  readonly maxLinks?: number;
  readonly maxHashtags?: number;
  readonly maxMentions?: number;
}
