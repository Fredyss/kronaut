export interface StepRecord {
  readonly name: string;
  readonly screenshot: string;
}

export interface DriveResult {
  readonly feature: string;
  readonly ok: boolean;
  readonly steps: readonly StepRecord[];
  readonly failedStep: string | null;
  readonly error: string | null;
  readonly trace: string;
}

export function runFolder(feature: string, instant: string): string {
  return `${instant.replace(/[:.]/g, '-')}-${feature}`;
}

export function screenshotName(index: number, step: string): string {
  const slug = step
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${String(index + 1).padStart(2, '0')}-${slug}.png`;
}
