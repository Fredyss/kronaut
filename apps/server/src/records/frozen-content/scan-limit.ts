export interface Texts {
  readonly content: string[];
  readonly settings: string[];
  readonly hasSettings: boolean;
}

export interface RequestTexts {
  readonly readable: boolean;
  readonly complete: boolean;
  readonly settingsSkipped: boolean;
  readonly channels: readonly Texts[];
}

// The scan is synchronous, so what one response scans is what every other request waits for: about a second at the worst.
export const SCAN_LIMIT = 1_000_000;

function sizeOf({ channels }: RequestTexts): number {
  const distinct = new Set(channels.flatMap(({ content, settings }) => [...settings, ...content]));
  return [...distinct].reduce((sum, text) => sum + text.length, 0);
}

// A text is scanned whole or not at all, because a cut could end in the middle of a link. Settings go first, because a reviewer can't read them.
function withinShare(request: RequestTexts, share: number): RequestTexts {
  const taken = new Set<string>();
  let left = share;
  const fits = (text: string): boolean => {
    if (taken.has(text)) return true;
    if (text.length > left) return false;
    left -= text.length;
    taken.add(text);
    return true;
  };
  const settings = request.channels.map((channel) => channel.settings.filter(fits));
  const channels = request.channels.map((channel, at) => ({
    ...channel,
    settings: settings[at] ?? [],
    content: channel.content.filter(fits),
  }));
  const settingsSkipped = channels.some(
    (channel, at) => channel.settings.length < (request.channels[at]?.settings.length ?? 0),
  );
  const contentSkipped = channels.some(
    (channel, at) => channel.content.length < (request.channels[at]?.content.length ?? 0),
  );
  return {
    ...request,
    complete: request.complete && !settingsSkipped && !contentSkipped,
    settingsSkipped,
    channels,
  };
}

// The smallest first, so a huge request can't use up what the others need.
export function withinScanLimit(
  requests: ReadonlyMap<string, RequestTexts>,
  limit = SCAN_LIMIT,
): Map<string, RequestTexts> {
  const sized = [...requests].map(([id, request]) => ({ id, request, size: sizeOf(request) }));
  sized.sort((a, b) => a.size - b.size);
  let left = limit;
  return new Map(
    sized.map(({ id, request, size }, at) => {
      const share = Math.floor(left / (sized.length - at));
      left -= Math.min(size, share);
      return [id, size <= share ? request : withinShare(request, share)];
    }),
  );
}
