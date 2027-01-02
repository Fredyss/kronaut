import * as z from 'zod';

export const DELETIONS_FILE = 'deletions.jsonl';

const WORKSPACE_KINDS = [
  'workspace.deletion_requested',
  'workspace.deletion_undone',
  'workspace.deleted',
] as const;

export type DeletionKind = (typeof WORKSPACE_KINDS)[number];

const At = z.iso.datetime();

const Entry = z.strictObject({ entry: z.uuid(), at: At, workspaceId: z.uuid() });

const LineSchema = z.union([
  Entry.extend({ kind: z.enum(WORKSPACE_KINDS) }),
  Entry.extend({ kind: z.literal('reviewer.erased'), reviewLinkIds: z.array(z.uuid()).min(1) }),
  Entry.extend({
    kind: z.literal('channel.data_deleted'),
    requestId: z.uuid(),
    deletedAt: At,
    channelIds: z.array(z.uuid()).min(1),
  }),
  z.strictObject({ log: z.uuid(), at: At, afterImport: z.boolean().optional() }),
  z.strictObject({ confirms: z.uuid(), at: At }),
  z.strictObject({ aborts: z.uuid(), at: At }),
]);

export type Line = z.output<typeof LineSchema>;

export function parseLine(text: string): Line | null {
  try {
    return LineSchema.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}
