import { apiErrorMessage } from '../locale/api-errors.ts';
import { type ErrorDetail, errorCode, errorDetails } from './errors.ts';

export type Placed<S extends string> = readonly [slot: S, text: string];

export type Place<S extends string> = (detail: ErrorDetail) => Placed<S> | null;

interface Placement<S extends string> {
  readonly placed: readonly Placed<S>[];
  readonly form?: string;
}

export type FieldErrors<S extends string> = Readonly<Partial<Record<S | 'form', string>>>;

export function placeDetails<S extends string>(error: unknown, place: Place<S>): Placement<S> {
  const details = errorDetails(error);
  const placed = details.map(place).filter((entry) => entry !== null);
  if (placed.length > 0 && placed.length === details.length) return { placed };
  return { placed, form: apiErrorMessage(errorCode(error)) };
}

export function fieldErrors<S extends string>(error: unknown, place: Place<S>): FieldErrors<S> {
  const { placed, form } = placeDetails(error, place);
  const errors: Partial<Record<S | 'form', string>> = {};
  for (const [slot, text] of placed) errors[slot] = text;
  if (form !== undefined) errors.form = form;
  return errors;
}

export function byPathAndCode<S extends string>(
  table: Readonly<Record<string, readonly [S, () => string]>>,
): Place<S> {
  return ({ path, code }) => {
    const key = `${path}:${code}`;
    const known = Object.hasOwn(table, key) ? table[key] : undefined;
    return known === undefined ? null : [known[0], known[1]()];
  };
}
