import { useEffect, useRef } from 'react';

type Browser = typeof import('./passkey-browser.ts');

// Opens the browser's own passkey window for a form, and only while the form is there. One that stayed open could
// leave a passkey on the device that Kronaut never got.
export function usePasskeyWindow() {
  const isHere = useRef(true);
  const close = useRef<(() => void) | null>(null);
  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
      close.current?.();
    };
  }, []);
  return async <O, T>(
    ask: () => Promise<O>,
    open: (browser: Browser, options: O) => Promise<T>,
  ): Promise<T> => {
    const browser = await import('./passkey-browser.ts');
    const options = await ask();
    if (!isHere.current) throw new Error('The form is gone');
    close.current = browser.closeWindow;
    try {
      return await open(browser, options);
    } finally {
      close.current = null;
    }
  };
}
