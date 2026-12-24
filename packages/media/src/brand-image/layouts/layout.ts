import type { Page } from '../page.ts';

export interface LayoutText {
  readonly id: string;
  readonly required: boolean;
  readonly max: number;
}

export interface Layout {
  readonly id: string;
  readonly version: number;
  readonly photo: 'none' | 'optional' | 'required';
  readonly fullPhoto?: boolean;
  readonly texts: readonly LayoutText[];
  readonly draw: (page: Page) => void;
}
