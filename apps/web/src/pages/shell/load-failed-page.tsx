import { Button } from '@kronaut/ui';
import { m } from '../../base/locale/i18n.ts';

// The browser reloads, because it keeps a file of the app that failed as failed. The state of the page stays.
export function LoadFailedPage() {
  return (
    <div
      role="alert"
      className="flex min-h-[60svh] flex-col items-center justify-center gap-4 p-6 text-center"
    >
      <h1 className="font-semibold text-xl">{m.page_failed()}</h1>
      <Button type="button" variant="outline" onClick={() => window.location.reload()}>
        {m.page_reload()}
      </Button>
    </div>
  );
}
