import { readFile } from 'node:fs/promises';
import { appendText, isErrno } from './log.ts';

async function completeLines(path: string): Promise<string[]> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return [];
    throw error;
  }
  return text
    .split('\n')
    .slice(0, -1)
    .filter((line) => line !== '');
}

// Only ever adds lines, so an empty log on a new data volume leaves the copy as it was.
export async function copyNewLines(from: string, to: string): Promise<number> {
  const copied = new Set(await completeLines(to));
  const added = (await completeLines(from)).filter((line) => !copied.has(line));
  if (added.length > 0) await appendText(to, `${added.join('\n')}\n`);
  return added.length;
}
