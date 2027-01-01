import { type BrokerReview, reviewBroker, type UsedApp } from './broker-review.ts';
import { messages, noArgs, stderrLogger, withDatabase } from './context.ts';
import { CommandError } from './errors.ts';
import { section } from './format.ts';

function appLine({ provider, host, clientId, status }: UsedApp): string {
  const place = host === '' ? provider : `${provider} ${host}`;
  return `${place}, ${clientId}, ${status}`;
}

function report({ serverApps, workspaces }: BrokerReview): string {
  const lines = (of: (workspace: BrokerReview['workspaces'][number]) => readonly string[]) =>
    workspaces.flatMap((workspace) =>
      of(workspace).map((line) => `${workspace.slug} (${workspace.id}): ${line}`),
    );
  return [
    section(
      messages.broker_review_webhooks({}),
      lines(({ webhooks }) => webhooks),
    ),
    section(
      messages.broker_review_shorteners({}),
      lines(({ shorteners }) => shorteners),
    ),
    section(messages.broker_review_server_apps({}), serverApps.map(appLine)),
    section(
      messages.broker_review_own_apps({}),
      lines(({ apps }) => apps.map(appLine)),
    ),
  ].join('\n\n');
}

export async function brokerReviewCommand(args: readonly string[]): Promise<void> {
  noArgs(args);
  const review = await withDatabase('KRONAUT_DATABASE_URL', (db) =>
    reviewBroker({ db, logger: stderrLogger }),
  );
  process.stdout.write(`${report(review)}\n`);
  if (review.failed > 0) {
    throw new CommandError((m) => m.broker_review_incomplete({}));
  }
}
