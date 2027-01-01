import { Readable } from 'node:stream';
import type { MediaStore } from '@kronaut/media';

const unused = () => Promise.reject(new Error('an export only checks and opens files'));

export function storeOf(open: MediaStore['open']): MediaStore {
  return {
    open,
    put: unused,
    has: unused,
    check: async () => ({ state: 'good', form: 'newest' }),
    allowsPlain: async () => true,
    formAt: unused,
    renew: unused,
    list: unused,
    arrivedAt: unused,
    delete: unused,
    removeTemporaryBefore: unused,
    withFile: unused,
  };
}

export function stuckStore(): MediaStore {
  return storeOf(async () => {
    const stream = new Readable({ read() {} });
    stream.push(Buffer.alloc(200_000));
    return { stream, size: 1_000_000 };
  });
}

export function failingStore(code: string): MediaStore {
  return storeOf(() => Promise.reject(Object.assign(new Error('no file for you'), { code })));
}
