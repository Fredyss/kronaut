import { expect, it } from 'vitest';
import { SHOWN_LIST } from './shown-list.ts';

const SERVER_LIST = '../../../../server/src/actors/assistant/data-list.ts';

it('describes the company and the data list version the server sends under', async () => {
  const server = await import(/* @vite-ignore */ new URL(SERVER_LIST, import.meta.url).href);
  expect({ company: server.AI_COMPANY, dataVersion: server.DATA_VERSION }).toEqual(SHOWN_LIST);
});
