import type {
  BaseContext,
  ConnectedAccount,
  ProviderApp,
  ProviderRuntime,
} from './provider-contract.ts';

export interface BotIdentity {
  readonly id: string;
  readonly username: string;
}

export interface ConnectChatInput {
  readonly app: ProviderApp;
  readonly chat: string;
}

export interface ChatConnector<C = unknown> {
  identifyBot(ctx: BaseContext, botToken: string): Promise<BotIdentity>;
  connectChat(ctx: BaseContext, input: ConnectChatInput): Promise<ConnectedAccount<C>>;
}

export type ChatRuntime<C = unknown, S = unknown> = ProviderRuntime<C, S> & ChatConnector<C>;

export function isChatRuntime<C, S>(runtime: ProviderRuntime<C, S>): runtime is ChatRuntime<C, S> {
  const candidate = runtime as Partial<ChatConnector<C>>;
  return typeof candidate.identifyBot === 'function' && typeof candidate.connectChat === 'function';
}
