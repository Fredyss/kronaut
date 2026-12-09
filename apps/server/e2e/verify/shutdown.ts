export interface Stoppable {
  readonly stop: () => Promise<void>;
}

export function shutdownOnce(
  started: Promise<Stoppable>,
  release: () => void,
): () => Promise<void> {
  let done: Promise<void> | null = null;
  return () => {
    done ??= started
      .then(
        (instance) => instance.stop(),
        () => undefined,
      )
      .finally(release);
    return done;
  };
}

export function signalHandler(
  shutdown: () => Promise<void>,
  exit: (code: number) => void,
  report: (err: unknown) => void,
): () => Promise<void> {
  let signalled = false;
  return async () => {
    if (signalled) {
      exit(130);
      return;
    }
    signalled = true;
    await shutdown().catch(report);
    exit(0);
  };
}

export type SignalOutcome = 'sent' | 'gone' | 'not-ours';

export function sendSignal(
  pid: number,
  name: NodeJS.Signals,
  kill: (pid: number, name: NodeJS.Signals) => void = (p, n) => process.kill(p, n),
): SignalOutcome {
  try {
    kill(pid, name);
    return 'sent';
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'ESRCH' ? 'gone' : 'not-ours';
  }
}
