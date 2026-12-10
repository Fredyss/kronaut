declare const WITNESSED: unique symbol;

export type Witnessed<T> = T & { readonly [WITNESSED]: true };

export function witness<T>(value: T): Witnessed<T> {
  return value as Witnessed<T>;
}
