import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { webSources, writesWithoutContract } from './write-contracts.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const WRITE = 'apps/web/src/content/x/writes.ts';
const KEYED = "const key = useWriteKey('create');\n";
const CONTRACT =
  "import { useX } from './writes.ts';\nwriteContract(() => useX().mutateAsync, c);\n";

function missing(files: Record<string, string>): string[] {
  return writesWithoutContract(new Map(Object.entries(files)));
}

describe('keyed writes', () => {
  it('each have a test beside them that runs the write contract', () => {
    const sources = webSources(ROOT);
    expect([...sources.keys()]).toContain('apps/web/src/content/tags/picker.tsx');
    expect(writesWithoutContract(sources)).toEqual([]);
  });

  it('flags a keyed write whose contract is missing, elsewhere or about another file', () => {
    expect(missing({ [WRITE]: KEYED, 'apps/web/src/content/x/writes.test.ts': CONTRACT })).toEqual(
      [],
    );
    expect(missing({ [WRITE]: KEYED })).toEqual([WRITE]);
    expect(missing({ [WRITE]: "const k = writeKey('copy');" })).toEqual([WRITE]);
    expect(missing({ [WRITE]: 'return useKeyedWrite(spec, effects);' })).toEqual([WRITE]);
    expect(missing({ [WRITE]: KEYED, 'apps/web/src/content/y/writes.test.ts': CONTRACT })).toEqual([
      WRITE,
    ]);
    const other = CONTRACT.replace('./writes.ts', './other.ts');
    expect(missing({ [WRITE]: KEYED, 'apps/web/src/content/x/writes.test.ts': other })).toEqual([
      WRITE,
    ]);
    const noRun = "import { useX } from './writes.ts';\n";
    expect(missing({ [WRITE]: KEYED, 'apps/web/src/content/x/writes.test.ts': noRun })).toEqual([
      WRITE,
    ]);
  });

  it('counts per-target keys and ignores comments and type-only imports', () => {
    const test = 'apps/web/src/content/x/writes.test.ts';
    expect(missing({ [WRITE]: "const keys = useWriteKeys('delete');\n" })).toEqual([WRITE]);
    expect(missing({ [WRITE]: `${KEYED}// useWriteKey('create')\n`, [test]: CONTRACT })).toEqual(
      [],
    );
    const commented = CONTRACT.replace('writeContract(', '// writeContract(');
    expect(missing({ [WRITE]: KEYED, [test]: commented })).toEqual([WRITE]);
    const typeOnly = CONTRACT.replace('import {', 'import type {');
    expect(missing({ [WRITE]: KEYED, [test]: typeOnly })).toEqual([WRITE]);
  });

  it('wants one contract per keyed write in the file', () => {
    const two = `${KEYED}const other = useWriteKey('delete');\n`;
    const test = 'apps/web/src/content/x/writes.test.ts';
    expect(missing({ [WRITE]: two, [test]: CONTRACT })).toEqual([WRITE]);
    expect(missing({ [WRITE]: two, [test]: `${CONTRACT}${CONTRACT}` })).toEqual([]);
  });
});
