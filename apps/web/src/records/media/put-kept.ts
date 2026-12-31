import type { MediaKeepResponse } from '@kronaut/sdk';
import type { QueryClient } from '@tanstack/react-query';

type Answer = Pick<MediaKeepResponse, 'id' | 'kept' | 'clearsOn'>;

function put(data: unknown, answer: Answer): unknown {
  if (Array.isArray(data)) {
    const next = data.map((each) => put(each, answer));
    return next.some((each, index) => each !== data[index]) ? next : data;
  }
  if (typeof data !== 'object' || data === null) return data;
  if ('id' in data && 'kept' in data) {
    const { kept, clearsOn } = answer;
    return data.id === answer.id ? { ...data, kept, clearsOn } : data;
  }
  for (const [name, inner] of Object.entries(data)) {
    if (name !== 'pages' && name !== 'items') continue;
    const next = put(inner, answer);
    if (next !== inner) return { ...data, [name]: next };
  }
  return data;
}

// Shows the answer of "Keep" wherever the video is, in a list or by itself, also when the next read of it fails. It
// brings only what "Keep" changes, because the answer can have the old state of what another save changes.
export function putKept(queryClient: QueryClient, workspaceId: string, answer: Answer): void {
  for (const [key, data] of queryClient.getQueriesData({ queryKey: ['media', workspaceId] })) {
    const next = put(data, answer);
    if (next !== data) queryClient.setQueryData(key, next);
  }
}
