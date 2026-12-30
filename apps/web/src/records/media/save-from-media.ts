import { isReachable } from '@kronaut/sdk';

const FRAME_KEPT_MS = 5 * 60_000;
const SLOW_AFTER_MS = 10_000;
// A busy media server answers after 45 seconds at the latest, so a longer silence means that nothing answers.
const ANSWERS_WITHIN_MS = 60_000;

function slow(): Promise<'slow'> {
  return new Promise((resolve) => setTimeout(() => resolve('slow'), SLOW_AFTER_MS));
}

// The media address is another origin: a link would leave the app when it answers with an error, and a new tab is blocked when the click is some seconds old.
export async function saveFromMedia(
  url: string,
  say: (outcome: 'slow' | 'failed') => void,
): Promise<void> {
  // Safari and Firefox report no failed connection of a frame, so it is tried first.
  const reachable = isReachable(url, ANSWERS_WITHIN_MS);
  const first = await Promise.race([reachable, slow()]);
  if (first === false) {
    say('failed');
    return;
  }
  const frame = document.createElement('iframe');
  const fail = () => {
    if (!frame.isConnected) return;
    frame.remove();
    say('failed');
  };
  frame.hidden = true;
  // Without it, Safari lets a page that comes in place of the file replace the app.
  frame.setAttribute('sandbox', 'allow-downloads');
  frame.src = url;
  // A download starts without `load`, so `load` means that a page came in place of the file.
  frame.addEventListener('load', fail);
  document.body.append(frame);
  setTimeout(() => frame.remove(), FRAME_KEPT_MS);
  if (first === true) return;
  say('slow');
  void reachable.then((answered) => {
    if (!answered) fail();
  });
}
