import { isReachable } from '@kronaut/sdk';

const SLOW_AFTER_MS = 10_000;
// With direct media, the proxy lets a download wait its turn, and one that waits longer than 15 minutes can't come any more.
const GIVEN_UP_AFTER_MS = 15 * 60_000;
// The limit above can come some minutes late in a tab in the background, and the failure is said only while the frame is there.
const FRAME_KEPT_MS = 20 * 60_000;

function slow(): Promise<'slow'> {
  return new Promise((resolve) => setTimeout(() => resolve('slow'), SLOW_AFTER_MS));
}

// The media address is another origin: a link would leave the app when it answers with an error, and a new tab is blocked when the click is some seconds old.
export async function saveFromMedia(
  url: string,
  say: (outcome: 'slow' | 'failed') => void,
): Promise<void> {
  // Safari and Firefox report no failed connection of a frame, so it is tried first.
  const reachable = isReachable(url, GIVEN_UP_AFTER_MS);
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
