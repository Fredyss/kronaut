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

// The Mann-Whitney test: how often the group would beat the rest this clearly if both did equally well. Ties make it stricter, never looser.
export function chanceOf(group: readonly number[], rest: readonly number[]): number {
  if (group.length === 0 || rest.length === 0) return 1;
  let wins = 0;
  for (const value of group) {
    for (const other of rest) wins += value > other ? 1 : value === other ? 0.5 : 0;
  }
  const pairs = group.length * rest.length;
  const spread = Math.sqrt((pairs * (group.length + rest.length + 1)) / 12);
  return upperTail((wins - pairs / 2 - 0.5) / spread);
}
