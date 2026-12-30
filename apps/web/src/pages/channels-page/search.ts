interface ChannelsSearch {
  readonly connected?: string;
  readonly error?: string;
  readonly pick?: string;
}

const SEARCH_VALUE_MAX = 64;
const PUBLIC_ID_LIST_MAX = 100 * 32;

function searchValue(value: unknown, max = SEARCH_VALUE_MAX): string | undefined {
  return typeof value === 'string' && value.length > 0 && value.length <= max ? value : undefined;
}

export function channelsSearch(search: Record<string, unknown>): ChannelsSearch {
  const connected = searchValue(search.connected, PUBLIC_ID_LIST_MAX);
  const error = searchValue(search.error);
  const pick = searchValue(search.pick);
  return {
    ...(connected === undefined ? {} : { connected }),
    ...(error === undefined ? {} : { error }),
    ...(pick === undefined ? {} : { pick }),
  };
}
