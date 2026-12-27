import * as z from 'zod';
import { bodyOf, ClickCount, callApi, ok, shortUrl } from './api.ts';
import { ShortenerFailed } from './failure.ts';
import type { Shortener, ShortenerClient } from './shortener.ts';

const KuttLink = z.object({ id: z.string().min(1).max(190), link: z.string() });

const KuttClicks = z.object({ id: z.string(), visit_count: ClickCount });

const DOT_SEGMENT = /^\.{1,2}$/;

export function kuttShortener({ http, config, signal }: ShortenerClient): Shortener {
  const auth = { 'x-api-key': config.key };
  const api = `${config.baseUrl}/api/v2`;
  return {
    async create(target) {
      const reply = await callApi(
        http,
        {
          method: 'POST',
          url: `${api}/links`,
          auth,
          body: { target, ...(config.domain === null ? {} : { domain: config.domain }) },
        },
        signal,
      );
      const link = bodyOf(KuttLink, reply);
      return { shortUrl: shortUrl(link.link), linkId: link.id };
    },
    async readClicks(linkId) {
      if (DOT_SEGMENT.test(linkId)) throw new ShortenerFailed('invalid_response');
      const url = `${api}/links/${encodeURIComponent(linkId)}/stats`;
      const link = bodyOf(KuttClicks, await callApi(http, { method: 'GET', url, auth }, signal));
      if (link.id !== linkId) throw new ShortenerFailed('invalid_response');
      return link.visit_count;
    },
    async checkKey() {
      ok(await callApi(http, { method: 'GET', url: `${api}/users`, auth }, signal));
    },
  };
}
