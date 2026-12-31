import { connect } from 'node:net';
import { type Exchange, type Exchanged, MAX_LINE_BYTES, NEWLINE } from './wire.ts';

export function overSocket(path: string): Exchange {
  return (line, deadlineMs, gone) =>
    new Promise((resolve) => {
      const chunks: Buffer[] = [];
      let size = 0;
      let written = false;
      const socket = connect({ path });
      const finish = (result: Exchanged): void => {
        clearTimeout(timer);
        gone?.removeEventListener('abort', lost);
        socket.destroy();
        resolve(result);
      };
      const lost = (): void => finish({ kind: written ? 'unknown' : 'not_started' });
      const timer = setTimeout(lost, deadlineMs);
      if (gone?.aborted === true) {
        lost();
        return;
      }
      gone?.addEventListener('abort', lost, { once: true });
      socket.once('connect', () => {
        written = true;
        socket.write(`${line}\n`);
      });
      socket.on('data', (chunk) => {
        chunks.push(chunk);
        size += chunk.length;
        const ended = chunk.at(-1) === NEWLINE;
        if (size > MAX_LINE_BYTES + (ended ? 1 : 0)) lost();
        else if (ended) finish({ kind: 'line', line: Buffer.concat(chunks).toString('utf8') });
      });
      socket.on('error', lost);
      socket.once('close', lost);
    });
}
