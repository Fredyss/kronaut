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

// The scan is synchronous, so what one response scans is what every other request waits for: up to about two seconds.
export const SCAN_LIMIT = 1_000_000;

// Links are looked for once in each distinct text, but every copy is still read for hidden characters.
const COPY_COST = 0.1;

type Admit = (text: string) => boolean;

// Settings and post text are scanned apart for a reviewer, so each has its own meter. A text that didn't fit is not seen yet: its next copy costs the full price again.
function meter(spend: (price: number) => boolean): Admit {
  const seen = new Set<string>();
  return (text) => {
    const price = seen.has(text) ? Math.ceil(text.length * COPY_COST) : text.length;
    if (!spend(price)) return false;
    seen.add(text);
    return true;
  };
}

function costOf({ channels }: RequestTexts): number {
  let cost = 0;
  const spend = (price: number): boolean => {
    cost += price;
    return true;
  };
  channels.flatMap(({ settings }) => settings).forEach(meter(spend));
  channels.flatMap(({ content }) => content).forEach(meter(spend));
  return cost;
}

interface Shared {
  readonly request: RequestTexts;
  readonly spent: number;
}

// A text is scanned whole or not at all, because a cut could end in the middle of a link. Settings go first, because a reviewer can't read them.
function withinShare(request: RequestTexts, share: number): Shared {
  let left = share;
  const spend = (price: number): boolean => {
    if (price > left) return false;
    left -= price;
    return true;
  };
  const settingFits = meter(spend);
  const textFits = meter(spend);
  const settings = request.channels.map((channel) =>
    channel.settings.filter((text) => settingFits(text)),
  );
  const channels = request.channels.map((channel, at) => ({
    ...channel,
    settings: settings[at] ?? [],
    content: channel.content.filter((text) => textFits(text)),
  }));
  const settingsSkipped = channels.some(
    (channel, at) => channel.settings.length < (request.channels[at]?.settings.length ?? 0),
  );
  const contentSkipped = channels.some(
    (channel, at) => channel.content.length < (request.channels[at]?.content.length ?? 0),
  );
  const complete = request.complete && !settingsSkipped && !contentSkipped;
  return { request: { ...request, complete, settingsSkipped, channels }, spent: share - left };
}

// Every request gets an equal share. The smallest go first, and what one leaves unspent goes to the ones after it.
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
      const shared = cost <= share ? { request, spent: cost } : withinShare(request, share);
      left -= shared.spent;
      return [id, shared.request];
    }),
  );
}
