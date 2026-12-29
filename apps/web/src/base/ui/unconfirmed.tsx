import { Button } from '@kronaut/ui';
import type { Failure } from '../api/write-failure.ts';
import { m } from '../locale/i18n.ts';

interface Retryable {
  readonly failure: Failure | null;
  readonly retrySafe: boolean;
  readonly isPending: boolean;
  retry(): void;
  reset(): void;
}

export function resetUnconfirmed(write: Retryable): void {
  if (write.failure?.class === 'ambiguous') write.reset();
}

export function editing<T>(write: Retryable, set: (value: T) => void): (value: T) => void {
  return (value) => {
    resetUnconfirmed(write);
    set(value);
  };
}

interface UnconfirmedProps {
  readonly write: Retryable;
  readonly blocked?: boolean;
}

export function Unconfirmed({ write, blocked = false }: UnconfirmedProps) {
  if (write.failure?.class !== 'ambiguous') return null;
  return (
    <div role="alert" className="flex flex-col gap-2 text-destructive text-sm">
      <p>{write.failure.text}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={write.isPending || blocked}
          onClick={() => write.retry()}
        >
          {m.write_retry()}
        </Button>
        {write.retrySafe ? (
          <span className="text-muted-foreground">{m.write_retry_safe()}</span>
        ) : null}
      </div>
    </div>
  );
}
