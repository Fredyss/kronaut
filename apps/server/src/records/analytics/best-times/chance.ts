export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? 0) + upper) / 2;
}

// Abramowitz and Stegun 7.1.26: the upper tail of the normal distribution, off by at most 1e-7.
function upperTail(z: number): number {
  if (z <= 0) return 1;
  const x = z / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const terms = [0.254829592, -0.284496736, 1.421413741, -1.453152027, 1.061405429];
  const sum = terms.reduceRight((rest, term) => t * (term + rest), 0);
  return (sum * Math.exp(-x * x)) / 2;
}

export interface Comparison {
  readonly group: readonly number[];
  readonly rest: readonly number[];
}

function winsOf({ group, rest }: Comparison): number {
  let wins = 0;
  for (const value of group) {
    for (const other of rest) wins += value > other ? 1 : value === other ? 0.5 : 0;
  }
  return wins;
}

// The Mann-Whitney test, added up over the post types: how often the group would beat the rest this clearly if both did equally well. Ties make it stricter, never looser.
export function chanceOf(comparisons: readonly Comparison[]): number {
  let lead = 0;
  let variance = 0;
  for (const comparison of comparisons) {
    const { group, rest } = comparison;
    const pairs = group.length * rest.length;
    lead += winsOf(comparison) - pairs / 2;
    variance += (pairs * (group.length + rest.length + 1)) / 12;
  }
  return variance === 0 ? 1 : upperTail((lead - 0.5) / Math.sqrt(variance));
}
