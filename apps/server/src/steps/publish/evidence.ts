declare const WITNESSED: unique symbol;

export type Witnessed<T> = T & { readonly [WITNESSED]: true };

export type Source = 'publish_error' | 'verify_answer' | 'recorded_attempt';

const witnessed = new WeakMap<object, Source>();

function witness<T extends object>(value: T, source: Source): Witnessed<T> {
  const known = witnessed.get(value);
  if (known !== undefined && known !== source)
    throw new Error(`evidence already witnessed as ${known}`);
  witnessed.set(Object.freeze(value), source);
  return value as Witnessed<T>;
}

export function witnessPublishError<T extends object>(value: T): Witnessed<T> {
  return witness(value, 'publish_error');
}

export function witnessVerifyAnswer<T extends object>(value: T): Witnessed<T> {
  return witness(value, 'verify_answer');
}

export function witnessRecordedAttempt<T extends object>(value: T): Witnessed<T> {
  return witness(value, 'recorded_attempt');
}

export function assertWitnessed(value: object, from: readonly Source[], holds: boolean): void {
  const source = witnessed.get(value);
  if (source === undefined) throw new Error('evidence that nothing was sent was not witnessed');
  if (!from.includes(source) || !holds) {
    throw new Error('witnessed evidence does not show that nothing was sent');
  }
}
