declare const WITNESSED: unique symbol;

export type Witnessed<T> = T & { readonly [WITNESSED]: true };

const witnessed = new WeakSet<object>();

export function witness<T extends object>(value: T): Witnessed<T> {
  witnessed.add(Object.freeze(value));
  return value as Witnessed<T>;
}

export function assertWitnessed(value: object, holds: boolean): void {
  if (!witnessed.has(value)) throw new Error('evidence that nothing was sent was not witnessed');
  if (!holds) throw new Error('witnessed evidence does not show that nothing was sent');
}
