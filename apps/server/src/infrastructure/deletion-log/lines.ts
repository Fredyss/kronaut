import * as z from 'zod';

export const DELETIONS_FILE = 'deletions.jsonl';

const DELETION_KINDS = [
  'workspace.deletion_requested',
  'workspace.deletion_undone',
  'workspace.deleted',
] as const;

export type DeletionKind = (typeof DELETION_KINDS)[number];

const At = z.iso.datetime();

const LineSchema = z.union([
  z.strictObject({ log: z.uuid(), at: At, afterImport: z.boolean().optional() }),
  z.strictObject({ entry: z.uuid(), at: At, kind: z.enum(DELETION_KINDS), workspaceId: z.uuid() }),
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
