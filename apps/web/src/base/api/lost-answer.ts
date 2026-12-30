export const LIMIT_MS = 60_000;

// Whether the server made the change is unknown.
export class LostAnswer extends Error {}

// A request without an end would hold the page for good.
export async function withinLimit<T>(answer: Promise<T>, limitMs = LIMIT_MS): Promise<T> {
  const limit = Promise.withResolvers<never>();
  const timer = setTimeout(() => limit.reject(new LostAnswer()), limitMs);
  try {
    return await Promise.race([answer, limit.promise]);
  } finally {
    clearTimeout(timer);
  }
}
