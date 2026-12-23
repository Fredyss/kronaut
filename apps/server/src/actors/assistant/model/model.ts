export const TIME_LIMIT_MS = 90_000;

export type FailureReason = 'declined' | 'unusable' | 'too_much' | 'image' | 'busy' | 'not_working';

export interface Prompt {
  readonly system: string;
  readonly input: string;
  readonly schema: Readonly<Record<string, unknown>>;
  readonly images: number;
}

export interface TokenUse {
  readonly input: number;
  readonly output: number;
}

// 'nothing' needs proof that the company charged nothing. Whatever may have cost money is 'unknown'.
export type Cost = { readonly microUsd: number; readonly tokens: TokenUse } | 'nothing' | 'unknown';

export type ModelResult = {
  readonly cost: Cost;
  readonly cause: string;
} & (
  | { readonly answer: unknown; readonly reason?: undefined }
  | { readonly reason: FailureReason }
);

export interface Model {
  readonly name: string;
  most(prompt: Prompt): number;
  ask(prompt: Prompt, images: readonly Uint8Array[], signal: AbortSignal): Promise<ModelResult>;
}
