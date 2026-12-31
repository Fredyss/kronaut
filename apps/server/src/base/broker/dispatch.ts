import type { Logger } from 'pino';
import * as z from 'zod';
import {
  BROKER_ACTIONS,
  type BrokerActionName,
  type BrokerAnswer,
  type BrokerInput,
  type BrokerOutcome,
  type BrokerRefusal,
  isBrokerAction,
} from './actions.ts';
import { keepingSecrets, withoutSecrets } from './secrets.ts';
import { fitsLine, nestsTooDeep } from './wire.ts';

type Outcome = BrokerOutcome<unknown>;

export type BrokerHandlers = {
  readonly [N in BrokerActionName]: (
    input: BrokerInput<N>,
    signal: AbortSignal,
  ) => Promise<BrokerAnswer<N>>;
};

type Handle = (input: unknown, signal: AbortSignal) => Promise<unknown>;

export type Dispatch = (line: string, gone: AbortSignal) => Promise<string>;

// For an input that fits its schema but that the app should have refused itself.
export class InvalidRequest extends Error {}

const RequestSchema = z.strictObject({ action: z.string(), input: z.unknown() });

export function replyLine(outcome: Outcome): string {
  return JSON.stringify(outcome);
}

function readRequest(line: string): z.infer<typeof RequestSchema> | null {
  if (nestsTooDeep(line)) return null;
  try {
    return RequestSchema.parse(JSON.parse(line));
  } catch {
    return null;
  }
}

function ended(signal: AbortSignal): Promise<Outcome> {
  return new Promise((resolve) => {
    if (signal.aborted) resolve({ kind: 'unknown' });
    signal.addEventListener('abort', () => resolve({ kind: 'unknown' }), { once: true });
  });
}

// An error's message can quote a secret or a person's text, so only its class and code are logged.
function errorKind(err: unknown): { error: string; code?: string } {
  if (!(err instanceof Error)) return { error: typeof err };
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? { error: err.name, code } : { error: err.name };
}

// `running` holds every action that hasn't ended, also one whose caller has gone.
export function createDispatch(
  handlers: Partial<BrokerHandlers>,
  logger: Logger,
  running: Set<Promise<unknown>> = new Set(),
): Dispatch {
  function refused(reason: BrokerRefusal): string {
    logger.warn({ reason }, 'broker refused a request');
    return replyLine({ kind: 'refused', reason });
  }

  async function run(name: BrokerActionName, input: unknown, signal: AbortSignal) {
    const spec = BROKER_ACTIONS[name];
    const handle = handlers[name] as Handle | undefined;
    if (handle === undefined) return { kind: 'refused', reason: 'unknown_action' } as const;
    const parsed = spec.input.safeParse(input);
    if (!parsed.success) return { kind: 'refused', reason: 'invalid_request' } as const;
    try {
      const answer = await keepingSecrets(async () =>
        spec.answer.parse(withoutSecrets(await handle(parsed.data, signal))),
      );
      return { kind: 'answer', answer } as const;
    } catch (err) {
      if (err instanceof InvalidRequest)
        return { kind: 'refused', reason: 'invalid_request' } as const;
      logger.error({ action: name, ...errorKind(err) }, 'broker action failed');
      return { kind: 'unknown' } as const;
    }
  }

  return async (line, gone) => {
    const request = readRequest(line);
    if (request === null) return refused('invalid_request');
    const { action } = request;
    if (!isBrokerAction(action)) return refused('unknown_action');
    const startedAt = performance.now();
    const deadline = AbortSignal.timeout(BROKER_ACTIONS[action].deadlineMs);
    const signal = AbortSignal.any([gone, deadline]);
    const handled = run(action, request.input, signal).finally(() => running.delete(handled));
    running.add(handled);
    const outcome = await Promise.race([handled, ended(signal)]);
    const reply = replyLine(outcome);
    const fits = fitsLine(reply);
    const ms = Math.round(performance.now() - startedAt);
    const quiet = action === 'ping' && outcome.kind === 'answer';
    logger[quiet ? 'debug' : 'info'](
      { action, outcome: fits ? outcome.kind : 'unknown', ms },
      'broker action',
    );
    return fits ? reply : replyLine({ kind: 'unknown' });
  };
}
