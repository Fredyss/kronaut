import { expect, it } from 'vitest';
import { readBody } from './body.ts';

function posted(...chunks: unknown[]): Request {
  const body = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
  return new Request('http://server.invalid/', { method: 'POST', body, duplex: 'half' });
}

it('joins the chunks of a body', async () => {
  const request = posted(new Uint8Array([1, 2]), new Uint8Array([3]));
  expect(await readBody(request, 3)).toEqual(new Uint8Array([1, 2, 3]));
});

it('refuses a body over the limit', async () => {
  expect(await readBody(posted(new Uint8Array(2), new Uint8Array(2)), 3)).toBeNull();
});

it('refuses a chunk whose size it cannot count', async () => {
  await expect(readBody(posted('text'), 3)).rejects.toThrow('the request body is not bytes');
});
