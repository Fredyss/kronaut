import { pino } from 'pino';
import { createDispatch } from '../dispatch.ts';
import { listenOnSocket } from '../listener.ts';
import { startWatchdog } from '../watchdog.ts';

const [path = '', mode] = process.argv.slice(2);
const dispatch = createDispatch(
  { ping: async () => ({ version: '1' }) },
  pino({ level: 'silent' }),
);
await listenOnSocket(path, dispatch);
startWatchdog({ path, everyMs: 200, misses: 3 });
process.stdout.write('listening\n');
if (mode === 'hang') {
  setTimeout(() => {
    for (;;);
  }, 500);
}
