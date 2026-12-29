const RUN_MAX = 100;
const NOT_DRAWN = /[\p{Cc}\p{Cf}\p{Co}\p{Default_Ignorable_Code_Point}]/gu;
const RUNS = /[\p{M}\p{Cs}]+/gu;

function* stringsIn(body: unknown): Generator<string> {
  const left: unknown[] = [body];
  while (left.length > 0) {
    const value = left.pop();
    if (typeof value === 'string') yield value;
    else if (typeof value === 'object' && value !== null) {
      for (const member of Object.values(value)) left.push(member);
    }
  }
}

// Normalizing takes quadratic time in the length of a run of combining marks, and no language writes a long one.
// Neighbouring text nodes are joined later, so the runs that start a string count together,
// and half a surrogate pair counts as a mark, because the join can complete it to one.
export function hasLongMarkRun(body: unknown): boolean {
  let leading = 0;
  for (const text of stringsIn(body)) {
    for (const { 0: run, index } of text.replace(NOT_DRAWN, '').matchAll(RUNS)) {
      if (index === 0) leading += run.length;
      if (Math.max(run.length, leading) > RUN_MAX) return true;
    }
  }
  return false;
}
