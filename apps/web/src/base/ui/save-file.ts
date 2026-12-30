export function saveFile(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  // On another origin a browser ignores `download` and opens the answer, which could be an error page in place of the app.
  if (link.origin === location.origin) link.download = '';
  else {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  document.body.append(link);
  link.click();
  link.remove();
}
