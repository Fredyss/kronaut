// The app's redirect URI is another site, so the browser leaves the single-page app for it.
export function leaveTo(url: string): void {
  window.location.assign(url);
}
