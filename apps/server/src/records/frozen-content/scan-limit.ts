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

// Links are looked for once in each distinct text, but every copy is still read for hidden characters.
const COPY_COST = 0.1;

function meter(): (text: string) => number {
  const seen = new Set<string>();
  return (text) => {
    if (seen.has(text)) return Math.ceil(text.length * COPY_COST);
    seen.add(text);
    return text.length;
  };
}

function costOf({ channels }: RequestTexts): number {
  const texts = channels.flatMap(({ content, settings }) => [...settings, ...content]);
  const cost = meter();
  return texts.reduce((sum, text) => sum + cost(text), 0);
}

// A text is scanned whole or not at all, because a cut could end in the middle of a link. Settings go first, because a reviewer can't read them.
function withinShare(request: RequestTexts, share: number): RequestTexts {
  const cost = meter();
  let left = share;
  const fits = (text: string): boolean => {
    const price = cost(text);
    if (price > left) return false;
    left -= price;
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

// Every request gets an equal share. The smallest go first, so that the larger ones get what those leave.
export function withinScanLimit(
  requests: ReadonlyMap<string, RequestTexts>,
  limit = SCAN_LIMIT,
): Map<string, RequestTexts> {
  const sized = [...requests].map(([id, request]) => ({ id, request, cost: costOf(request) }));
  sized.sort((a, b) => a.cost - b.cost);
  let left = limit;
  return new Map(
    sized.map(({ id, request, cost }, at) => {
      const share = Math.floor(left / (sized.length - at));
      left -= Math.min(cost, share);
      return [id, cost <= share ? request : withinShare(request, share)];
    }),
  );
}
