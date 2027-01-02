import { createDatabase } from '@kronaut/db';
import { TEST_SEALING } from '@kronaut/media/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { exportFilesIn } from '../files.ts';
import { runExport } from '../run.ts';
import { stuckStore } from './stores.ts';

const [connectionString = '', root = '', workspaceId = '', id = ''] = process.argv.slice(2);

await runExport(
  {
    db: createDatabase({ connectionString }),
    store: stuckStore(),
    files: exportFilesIn(root, TEST_SEALING),
    logger: pino({ level: 'silent' }),
    now: () => Temporal.Now.instant(),
  },
  { workspaceId, id },
  { final: false },
);
