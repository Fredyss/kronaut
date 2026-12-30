import { isReachable } from '@kronaut/sdk';

const FRAME_KEPT_MS = 5 * 60_000;

// The media address is another origin: a link would leave the app when it answers with an error, and a new tab is blocked when the click is some seconds old.
export async function saveFromMedia(url: string, onFailed: () => void): Promise<void> {
  // Safari and Firefox report no failed connection of a frame, so it is tried first.
  if (!(await isReachable(url))) {
    onFailed();
    return;
  }
  const frame = document.createElement('iframe');
  frame.hidden = true;
  // Without it, Safari lets a page that comes in place of the file replace the app.
  frame.setAttribute('sandbox', 'allow-downloads');
  frame.src = url;
  // A download starts without `load`, so `load` means that a page came in place of the file.
  frame.addEventListener('load', () => {
    frame.remove();
    onFailed();
  });
  document.body.append(frame);
  setTimeout(() => frame.remove(), FRAME_KEPT_MS);
}
