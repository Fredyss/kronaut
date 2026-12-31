declare const WITNESSED: unique symbol;

export type Witnessed<T> = T & { readonly [WITNESSED]: true };

// Both come from the broker: what it answered before anything was sent, and what it wrote down about a send.
export type Source = 'broker_answer' | 'send_record';

const witnessed = new WeakMap<object, Source>();

function witness<T extends object>(value: T, source: Source): Witnessed<T> {
  const known = witnessed.get(value);
  if (known !== undefined && known !== source)
    throw new Error(`evidence already witnessed as ${known}`);
  witnessed.set(Object.freeze(value), source);
  return value as Witnessed<T>;
}

export function witnessBrokerAnswer<T extends object>(value: T): Witnessed<T> {
  return witness(value, 'broker_answer');
}

export function witnessSendRecord<T extends object>(value: T): Witnessed<T> {
  return witness(value, 'send_record');
}

export function assertWitnessed(value: object, from: readonly Source[], holds: boolean): void {
  const source = witnessed.get(value);
  if (source === undefined) throw new Error('evidence that nothing was sent was not witnessed');
  if (!from.includes(source) || !holds) {
    throw new Error('witnessed evidence does not show that nothing was sent');
  }
}
