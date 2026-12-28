import { createHash } from 'node:crypto';
import type { Actor, TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { HttpError } from '../../base/http/errors.ts';
import { IDEMPOTENCY_HEADER, idempotencyKey } from '../../base/http/pipeline/idempotency.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { requireSession } from '../../identity/auth/events.ts';
import type { Answer } from './answer.ts';
import { type CallDeps, type Called, callModel } from './call.ts';
import { type Context, gather } from './context/gather.ts';
import { namedChannels } from './question.ts';
import { checkMember, checkMemberAgain, type Member, type SecondLook } from './rights.ts';
import type { Run, RunKey, Runs } from './runs/runs.ts';

const SYSTEM: Actor = { kind: 'system' };

export interface AskDeps extends CallDeps, SecondLook {
  readonly runs: Runs;
  readonly providers: ProviderRegistry;
}

function runKey({ ctx, workspaceId, question }: Member): RunKey {
  return {
    workspaceId,
    userId: requireSession(ctx).userId,
    key: idempotencyKey(ctx.header(IDEMPOTENCY_HEADER)),
    hash: createHash('sha256').update(JSON.stringify(question)).digest(),
  };
}

async function prepare(trx: TenantDb, deps: AskDeps, member: Member, key: RunKey) {
  await checkMember(trx, member);
  const replay = await deps.runs.find(trx, key);
  if (replay !== null) return { replay };
  const { ctx, workspaceId, question } = member;
  const asking = {
    workspaceId,
    scope: ctx.accessScope ?? null,
    now: ctx.now,
    providers: deps.providers,
  };
  return { context: await gather(trx, asking, question) };
}

async function begin(trx: TenantDb, deps: AskDeps, asked: Asked) {
  const { member, key, context } = asked;
  const begun = await deps.runs.begin(trx, key, deps.model.most(context.prompt));
  if ('run' in begun) {
    await writeResourceAudit(trx, member.ctx, {
      workspaceId: member.workspaceId,
      action: 'assistant.asked',
      resourceKind: 'assistant_run',
      resourceId: begun.run.id,
      args: {
        kind: member.question.kind,
        brand_id: context.brandId,
        channels: new Set(namedChannels(member.question).map(({ publicId }) => publicId)).size,
      },
    });
  }
  return begun;
}

interface Asked {
  readonly member: Member;
  readonly key: RunKey;
  readonly context: Context;
}

interface LoggedCall {
  readonly run: Run;
  readonly called: Called;
  readonly ms: number;
  readonly model: string;
}

function log(logger: Logger, call: LoggedCall): void {
  const { answer, cost, cause } = call.called;
  const line = {
    run: call.run.id,
    model: call.model,
    outcome: answer.status === 'proposed' ? 'proposed' : answer.reason,
    cause,
    ms: Math.round(call.ms),
    ...(typeof cost === 'string' ? {} : { tokens: cost.tokens }),
  };
  const operator = answer.status === 'failed' && answer.reason === 'not_working';
  if (operator) logger.error(line, 'the AI company refused the call; check its key and account');
  else logger.info(line, 'the assistant was asked');
}

// Not ctx.tenant, which refuses someone who lost their rights during the call: its cost counts all the same, and
// checkMemberAgain then keeps the answer from them. A database error can quote the row it failed on, which holds the answer.
async function end(deps: AskDeps, { ctx }: Member, run: Run, called: Called): Promise<void> {
  try {
    await deps.db.withTenant(run.workspaceId, SYSTEM, (trx) => deps.runs.end(trx, run, called));
  } catch {
    ctx.logger.error({ run: run.id }, 'the end of an assistant run could not be stored');
    throw new HttpError('internal', 'The answer could not be stored.');
  }
}

export async function ask(deps: AskDeps, member: Member): Promise<Answer> {
  const { ctx, workspaceId, question } = member;
  const key = runKey(member);
  const prepared = await ctx.tenant((trx) => prepare(trx, deps, member, key));
  if ('replay' in prepared) return prepared.replay;
  const { context } = prepared;
  const begun = await ctx.tenant((trx) => begin(trx, deps, { member, key, context }));
  if ('replay' in begun) return begun.replay;
  const started = performance.now();
  const called = await callModel(deps, { workspaceId, kind: question.kind, context });
  const ms = performance.now() - started;
  log(ctx.logger, { run: begun.run, called, ms, model: deps.model.name });
  await end(deps, member, begun.run, called);
  await checkMemberAgain(deps, member);
  return called.answer;
}
