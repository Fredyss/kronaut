export interface RunnableStep<P, C> {
  readonly name: string;
  readonly run: (page: P, ctx: C) => Promise<void>;
}

export interface RunnableDrive<P, C> {
  readonly steps: readonly RunnableStep<P, C>[];
  readonly teardown?: (page: P, ctx: C) => Promise<void>;
}

export interface StepOutcome {
  readonly name: string;
  readonly screenshot: string | null;
}

export interface RunOutcome {
  readonly steps: readonly StepOutcome[];
  readonly failure: { readonly step: string; readonly error: string } | null;
  readonly teardownError: string | null;
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export async function runDrive<P, C>(
  drive: RunnableDrive<P, C>,
  page: P,
  ctx: C,
  snap: (index: number, step: string) => Promise<string>,
): Promise<RunOutcome> {
  const steps: StepOutcome[] = [];
  let failure: RunOutcome['failure'] = null;
  for (const [index, step] of drive.steps.entries()) {
    try {
      await step.run(page, ctx);
    } catch (err) {
      failure = { step: step.name, error: message(err) };
    }
    let screenshot: string | null = null;
    try {
      screenshot = await snap(index, step.name);
    } catch {
      screenshot = null;
    }
    steps.push({ name: step.name, screenshot });
    if (failure !== null) break;
  }
  let teardownError: string | null = null;
  try {
    await drive.teardown?.(page, ctx);
  } catch (err) {
    teardownError = message(err);
  }
  return { steps, failure, teardownError };
}

export function parseDriveArgs(
  argv: readonly string[],
  known: Readonly<Record<string, unknown>>,
): { readonly feature: string | null; readonly known: boolean; readonly headed: boolean } {
  const feature = argv.find((arg) => !arg.startsWith('--')) ?? null;
  return {
    feature,
    known: feature !== null && Object.hasOwn(known, feature),
    headed: argv.includes('--headed'),
  };
}
