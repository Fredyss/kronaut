export type Column = readonly number[];

const NOTHING_LEFT = 1e-9;

export function dot(a: Column, b: Column): number {
  let sum = 0;
  for (let index = 0; index < a.length; index++) sum += (a[index] ?? 0) * (b[index] ?? 0);
  return sum;
}

export function without(basis: readonly Column[], column: Column): Column {
  const left = [...column];
  for (const part of basis) {
    const share = dot(part, left);
    for (let index = 0; index < left.length; index++) {
      left[index] = (left[index] ?? 0) - share * (part[index] ?? 0);
    }
  }
  return left;
}

// Gram-Schmidt, run twice per column to stay exact; a column the others already explain adds nothing.
export function basisOf(columns: readonly Column[]): Column[] {
  const basis: Column[] = [];
  for (const column of columns) {
    const left = without(basis, without(basis, column));
    const length = dot(left, left);
    if (length <= NOTHING_LEFT * dot(column, column)) continue;
    basis.push(left.map((value) => value / Math.sqrt(length)));
  }
  return basis;
}

export function indicators(labels: readonly (string | number)[]): Column[] {
  return [...new Set(labels)].map((label) => labels.map((other) => (other === label ? 1 : 0)));
}

// The products of two columns, added up per week or month; `labels` count from 0.
export function sumsBy(labels: readonly number[], a: Column, b: Column): Column {
  const sums = new Array<number>(Math.max(0, ...labels) + 1).fill(0);
  for (const [index, label] of labels.entries()) {
    sums[label] = (sums[label] ?? 0) + (a[index] ?? 0) * (b[index] ?? 0);
  }
  return sums;
}
